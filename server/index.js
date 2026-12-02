import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import session from 'express-session';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { supabase, seedDatabaseIfEmpty } from './db.js';
import { sendTicketEmail, getLatestEmailPreview } from './mailer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.join(__dirname, '..', 'dist');

const app = express();
const PORT = process.env.PORT || 3001;
const TICKET_HMAC_SECRET =
  process.env.TICKET_HMAC_SECRET ||
  process.env.SESSION_SECRET ||
  'cubetech-ticket-hmac-secret-2026';

app.set('trust proxy', 1);
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'cubetech-local-dev-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60 * 8,
    },
  })
);

// Module 14: Rate limiters for ticket lookup and door check-in endpoints
const ticketLookupLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many ticket lookup attempts. Please wait a minute and try again.' },
});

const staffCheckInLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many check-in requests. Slow down and try again shortly.' },
});

// Module 14: Cryptographically random + HMAC-SHA256 signed ticket code generator
function generateSecureTicketCode(codePrefix) {
  const prefix = (codePrefix || 'EVT').toUpperCase();
  const nonce = crypto.randomBytes(5).toString('hex').toUpperCase();
  const payload = `${prefix}-${nonce}`;
  const sig = crypto
    .createHmac('sha256', TICKET_HMAC_SECRET)
    .update(payload)
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();
  return `${payload}-${sig}`;
}

function isPlausibleTicketCode(code) {
  if (!code || typeof code !== 'string') return false;
  const trimmed = code.trim().toUpperCase();
  return /^[A-Z0-9]{2,10}-[A-Z0-9]{6,12}(-[A-F0-9]{8})?$/.test(trimmed);
}

function requireStaff(req, res, next) {
  if (!req.session?.staffUser) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

function requireOrganizer(req, res, next) {
  if (!req.session?.staffUser) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (req.session.staffUser.role !== 'organizer') {
    return res.status(403).json({
      error: 'Forbidden: Only Organizer accounts can perform this action.',
    });
  }
  next();
}

async function recordAuditLog(staffUser, action, targetId, details = '') {
  try {
    const { error } = await supabase.from('audit_logs').insert({
      staff_user_id: staffUser?.id || null,
      staff_username: staffUser?.username || 'system',
      action,
      target_id: String(targetId),
      details,
    });
    if (error) {
      console.error('[AuditLog] Insert error:', error.message);
    }
  } catch (err) {
    console.error('[AuditLog] Failed to record:', err.message);
  }
}

async function getWaitlistPosition(eventId, registrationId) {
  const { data: waitlisted } = await supabase
    .from('registrations')
    .select('id')
    .eq('event_id', eventId)
    .eq('status', 'Waitlisted')
    .order('registered_at', { ascending: true })
    .order('id', { ascending: true });

  const idx = (waitlisted || []).findIndex((r) => r.id === registrationId);
  return idx >= 0 ? idx + 1 : null;
}

// 1. GET /api/events
app.get('/api/events', async (req, res) => {
  const { data: events, error: eventsErr } = await supabase
    .from('events')
    .select('*')
    .eq('status', 'Published')
    .order('id', { ascending: true });

  if (eventsErr) return res.status(500).json({ error: eventsErr.message });

  const { data: allRegs, error: regsErr } = await supabase
    .from('registrations')
    .select('event_id, status')
    .in('status', ['Confirmed', 'Checked in', 'Waitlisted']);

  if (regsErr) return res.status(500).json({ error: regsErr.message });

  const countByEvent = {};
  const waitlistByEvent = {};
  for (const r of allRegs || []) {
    if (r.status === 'Waitlisted') {
      waitlistByEvent[r.event_id] = (waitlistByEvent[r.event_id] || 0) + 1;
    } else {
      countByEvent[r.event_id] = (countByEvent[r.event_id] || 0) + 1;
    }
  }

  const enriched = events.map((ev) => {
    const registered_count = countByEvent[ev.id] || 0;
    const waitlist_count = waitlistByEvent[ev.id] || 0;
    return {
      ...ev,
      registered_count,
      waitlist_count,
      spots_left: Math.max(0, ev.capacity - registered_count),
      is_full: registered_count >= ev.capacity,
    };
  });

  res.json(enriched);
});

// 2. POST /api/events/:eventId/register (atomic + email confirmation)
app.post('/api/events/:eventId/register', async (req, res) => {
  const eventId = Number(req.params.eventId);
  const full_name = (req.body.full_name || '').trim();
  const email = (req.body.email || '').trim();
  const mobile = (req.body.mobile || '').trim();

  if (!full_name || !email || !mobile) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const { data: eventMeta, error: metaErr } = await supabase
    .from('events')
    .select('id, code_prefix')
    .eq('id', eventId)
    .maybeSingle();

  if (metaErr) return res.status(500).json({ error: metaErr.message });
  if (!eventMeta) return res.status(404).json({ error: 'Event not found.' });

  const ticket_code = generateSecureTicketCode(eventMeta.code_prefix);

  const { data: rpcResult, error: rpcErr } = await supabase.rpc('register_attendee_atomic', {
    p_event_id: eventId,
    p_full_name: full_name,
    p_email: email,
    p_mobile: mobile,
    p_ticket_code: ticket_code,
  });

  if (rpcErr) {
    if (rpcErr.code === '23505') {
      return res.status(409).json({
        error: 'This email is already registered for this event.',
        fieldErrors: { email: 'This email is already registered for this event.' },
      });
    }
    return res.status(500).json({ error: rpcErr.message });
  }

  if (rpcResult?.error) {
    const statusCode = rpcResult.code || 409;
    return res.status(statusCode).json({
      error: rpcResult.error,
      ...(rpcResult.duplicate ? { fieldErrors: { email: rpcResult.error } } : {}),
    });
  }

  const waitlist_position = rpcResult.waitlist_position ?? null;

  // Module 15: Send confirmation / waitlist email with QR code
  const emailResult = await sendTicketEmail({
    type: 'registration',
    registration: rpcResult.registration,
    event: rpcResult.event,
    waitlistPosition: waitlist_position,
  });

  res.status(201).json({
    ...rpcResult.registration,
    event: rpcResult.event,
    waitlist_position,
    email_preview_url: emailResult.previewUrl || null,
  });
});

// 3. POST /api/tickets/lookup
app.post('/api/tickets/lookup', ticketLookupLimiter, async (req, res) => {
  const ticket_code = (req.body.ticket_code || '').trim().toUpperCase();
  const email = (req.body.email || '').trim().toLowerCase();

  if (!isPlausibleTicketCode(ticket_code) || !email) {
    return res.status(404).json({ error: 'Ticket not found' });
  }

  const { data: reg, error } = await supabase
    .from('registrations')
    .select('*')
    .eq('ticket_code', ticket_code)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!reg || reg.email.toLowerCase() !== email) {
    return res.status(404).json({ error: 'Ticket not found' });
  }

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('id', reg.event_id)
    .single();

  const waitlist_position =
    reg.status === 'Waitlisted'
      ? await getWaitlistPosition(reg.event_id, reg.id)
      : null;

  res.json({ ...reg, event, waitlist_position });
});

// 3b. POST /api/tickets/cancel
app.post('/api/tickets/cancel', ticketLookupLimiter, async (req, res) => {
  const ticket_code = (req.body.ticket_code || '').trim().toUpperCase();
  const email = (req.body.email || '').trim().toLowerCase();

  if (!ticket_code || !email) {
    return res.status(400).json({ error: 'Ticket code and email are required.' });
  }

  const { data: reg, error } = await supabase
    .from('registrations')
    .select('*')
    .eq('ticket_code', ticket_code)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!reg || reg.email.toLowerCase() !== email) {
    return res.status(404).json({ error: 'Ticket not found.' });
  }

  if (reg.status === 'Checked in') {
    return res.status(409).json({
      error: 'Checked-in registrations cannot be cancelled.',
    });
  }

  if (reg.status === 'Cancelled') {
    return res.status(400).json({
      error: 'This registration is already cancelled.',
    });
  }

  const cancelled_at = new Date().toISOString();
  const { data: updated, error: updateErr } = await supabase
    .from('registrations')
    .update({ status: 'Cancelled', cancelled_at })
    .eq('id', reg.id)
    .select()
    .single();

  if (updateErr) return res.status(500).json({ error: updateErr.message });

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('id', updated.event_id)
    .single();

  res.json({ ...updated, event, waitlist_position: null });
});

// 4. POST /api/staff/login
app.post('/api/staff/login', async (req, res) => {
  const username = (req.body.username || '').trim();
  const password = req.body.password || '';

  const { data: staff, error } = await supabase
    .from('staff_users')
    .select('*')
    .eq('username', username)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!staff || !bcrypt.compareSync(password, staff.password_hash)) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const user = {
    id: staff.id,
    name: staff.name,
    username: staff.username,
    role: staff.role === 'door_staff' ? 'door_staff' : 'organizer',
  };
  req.session.staffUser = user;
  res.json({ user });
});

// 5. GET /api/staff/me
app.get('/api/staff/me', requireStaff, (req, res) => {
  res.json({ user: req.session.staffUser });
});

// 6. POST /api/staff/logout
app.post('/api/staff/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

// 7. POST /api/staff/checkin (both organizer and door_staff allowed)
app.post('/api/staff/checkin', requireStaff, staffCheckInLimiter, async (req, res) => {
  const event_id = Number(req.body.event_id);
  const ticket_code = (req.body.ticket_code || '').trim().toUpperCase();

  if (!isPlausibleTicketCode(ticket_code)) {
    return res.json({
      result: 'invalid',
      message: 'Invalid ticket',
      detail: 'Ticket code format is invalid or forged.',
    });
  }

  const { data: reg, error } = await supabase
    .from('registrations')
    .select('*')
    .eq('event_id', event_id)
    .eq('ticket_code', ticket_code)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });

  if (!reg) {
    return res.json({
      result: 'invalid',
      message: 'Invalid ticket',
      detail: 'Ticket code does not exist or belongs to a different event.',
    });
  }

  if (reg.status === 'Cancelled') {
    return res.json({
      result: 'cancelled',
      message: 'Cancelled',
      attendee_name: reg.full_name,
      ticket_code: reg.ticket_code,
      cancelled_at: reg.cancelled_at,
      detail: 'This registration was cancelled and is no longer valid for entry.',
    });
  }

  if (reg.status === 'Waitlisted') {
    const pos = await getWaitlistPosition(event_id, reg.id);
    return res.json({
      result: 'waitlisted',
      message: 'On waitlist — not confirmed',
      attendee_name: reg.full_name,
      ticket_code: reg.ticket_code,
      waitlist_position: pos,
      detail: `Attendee is #${pos || '?'} on the waitlist and has not been promoted to a confirmed seat.`,
    });
  }

  if (reg.status === 'Checked in') {
    return res.json({
      result: 'already_checked_in',
      message: 'Already checked in',
      registration_id: reg.id,
      attendee_name: reg.full_name,
      ticket_code: reg.ticket_code,
      checked_in_at: reg.checked_in_at,
    });
  }

  const checked_in_at = new Date().toISOString();
  const { data: updatedRows, error: updateErr } = await supabase
    .from('registrations')
    .update({ status: 'Checked in', checked_in_at })
    .eq('id', reg.id)
    .eq('status', 'Confirmed')
    .select();

  if (updateErr) return res.status(500).json({ error: updateErr.message });

  if (!updatedRows || updatedRows.length === 0) {
    const { data: latestReg } = await supabase
      .from('registrations')
      .select('*')
      .eq('id', reg.id)
      .single();

    return res.json({
      result: 'already_checked_in',
      message: 'Already checked in',
      registration_id: reg.id,
      attendee_name: reg.full_name,
      ticket_code: reg.ticket_code,
      checked_in_at: latestReg?.checked_in_at || checked_in_at,
    });
  }

  await recordAuditLog(
    req.session.staffUser,
    'CHECK_IN',
    reg.ticket_code,
    `Checked in ${reg.full_name} (Event #${event_id})`
  );

  const { data: eventRegs } = await supabase
    .from('registrations')
    .select('status')
    .eq('event_id', event_id);

  const { data: evRow } = await supabase
    .from('events')
    .select('capacity')
    .eq('id', event_id)
    .single();

  const activeRegs = (eventRegs || []).filter((r) =>
    ['Confirmed', 'Checked in'].includes(r.status)
  );
  const checkedInCount = (eventRegs || []).filter(
    (r) => r.status === 'Checked in'
  ).length;

  res.json({
    result: 'checked_in',
    message: 'Checked in',
    registration_id: reg.id,
    attendee_name: reg.full_name,
    ticket_code: reg.ticket_code,
    checked_in_at,
    totals: {
      registered: activeRegs.length,
      capacity: evRow?.capacity || 0,
      checked_in: checkedInCount,
    },
  });
});

// 8. GET /api/staff/events/:eventId/attendees
app.get('/api/staff/events/:eventId/attendees', requireStaff, async (req, res) => {
  const eventId = Number(req.params.eventId);
  const q = (req.query.q || '').trim().toLowerCase();

  const { data: event, error: evErr } = await supabase
    .from('events')
    .select('*')
    .eq('id', eventId)
    .maybeSingle();

  if (evErr) return res.status(500).json({ error: evErr.message });

  const { data: allRegs, error: regErr } = await supabase
    .from('registrations')
    .select('*')
    .eq('event_id', eventId)
    .order('id', { ascending: false });

  if (regErr) return res.status(500).json({ error: regErr.message });

  const all = allRegs || [];

  const waitlistedOrdered = all
    .filter((r) => r.status === 'Waitlisted')
    .sort((a, b) => {
      const tDiff = new Date(a.registered_at) - new Date(b.registered_at);
      return tDiff !== 0 ? tDiff : a.id - b.id;
    });
  const positionMap = new Map();
  waitlistedOrdered.forEach((r, idx) => positionMap.set(r.id, idx + 1));

  const enrichedAll = all.map((r) => ({
    ...r,
    waitlist_position: positionMap.get(r.id) || null,
  }));

  const attendees = q
    ? enrichedAll.filter(
        (r) =>
          r.full_name.toLowerCase().includes(q) ||
          r.ticket_code.toLowerCase().includes(q)
      )
    : enrichedAll;

  const registeredCount = all.filter((r) =>
    ['Confirmed', 'Checked in'].includes(r.status)
  ).length;
  const capacity = event?.capacity || 0;

  res.json({
    event,
    totals: {
      registered: registeredCount,
      capacity,
      spots_left: Math.max(0, capacity - registeredCount),
      checked_in: all.filter((r) => r.status === 'Checked in').length,
      waitlisted: waitlistedOrdered.length,
      cancelled: all.filter((r) => r.status === 'Cancelled').length,
    },
    attendees,
  });
});

// 9. GET /api/staff/events
app.get('/api/staff/events', requireStaff, async (req, res) => {
  const { data: events, error: eventsErr } = await supabase
    .from('events')
    .select('*')
    .order('starts_at', { ascending: true });

  if (eventsErr) return res.status(500).json({ error: eventsErr.message });

  const { data: regs, error: regsErr } = await supabase
    .from('registrations')
    .select('event_id, status');

  if (regsErr) return res.status(500).json({ error: regsErr.message });

  const statsByEvent = {};
  for (const r of regs || []) {
    if (!statsByEvent[r.event_id]) {
      statsByEvent[r.event_id] = {
        confirmedOnly: 0,
        checkedIn: 0,
        waitlisted: 0,
        cancelled: 0,
      };
    }
    const bucket = statsByEvent[r.event_id];
    if (r.status === 'Confirmed') bucket.confirmedOnly += 1;
    else if (r.status === 'Checked in') bucket.checkedIn += 1;
    else if (r.status === 'Waitlisted') bucket.waitlisted += 1;
    else if (r.status === 'Cancelled') bucket.cancelled += 1;
  }

  const now = new Date();
  const enriched = (events || []).map((ev) => {
    const s = statsByEvent[ev.id] || {
      confirmedOnly: 0,
      checkedIn: 0,
      waitlisted: 0,
      cancelled: 0,
    };
    const registered_count = s.confirmedOnly + s.checkedIn;
    const has_started = now >= new Date(ev.starts_at);
    return {
      ...ev,
      registered_count,
      confirmed_count: registered_count,
      checked_in_count: s.checkedIn,
      waitlist_count: s.waitlisted,
      cancelled_count: s.cancelled,
      has_started,
      no_shows_count: has_started ? s.confirmedOnly : null,
      spots_left: Math.max(0, ev.capacity - registered_count),
      is_full: registered_count >= ev.capacity,
    };
  });

  res.json(enriched);
});

// 10. POST /api/staff/events (Organizer only)
app.post('/api/staff/events', requireOrganizer, async (req, res) => {
  const title = (req.body.title || '').trim();
  const description = (req.body.description || '').trim();
  const venue = (req.body.venue || '').trim();
  const category = (req.body.category || 'WORKSHOP').trim().toUpperCase();
  const banner_theme = (req.body.banner_theme || 'sky').trim();
  const status = (req.body.status || 'Draft').trim();
  const starts_at = req.body.starts_at;
  const ends_at = req.body.ends_at;
  const parsedCapacity = Number(req.body.capacity);

  if (!title || !description || !venue || !starts_at || !ends_at) {
    return res.status(400).json({ error: 'All event fields are required.' });
  }

  if (!['Draft', 'Published', 'Closed'].includes(status)) {
    return res.status(400).json({ error: 'Status must be Draft, Published, or Closed.' });
  }

  const startDate = new Date(starts_at);
  const endDate = new Date(ends_at);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return res.status(400).json({ error: 'Valid start and end times are required.' });
  }
  if (endDate <= startDate) {
    return res.status(400).json({ error: 'End time must be after start time.' });
  }

  if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
    return res.status(400).json({ error: 'Capacity must be at least 1.' });
  }

  const { data: existingEvents } = await supabase
    .from('events')
    .select('code_prefix');

  const maxNum = (existingEvents || []).reduce((max, ev) => {
    const match = /^EVT(\d+)$/i.exec(ev.code_prefix || '');
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  const code_prefix = `EVT${maxNum + 1}`;

  const { data: created, error: insertErr } = await supabase
    .from('events')
    .insert({
      code_prefix,
      category,
      banner_theme,
      title,
      description,
      venue,
      starts_at,
      ends_at,
      capacity: parsedCapacity,
      status,
    })
    .select()
    .single();

  if (insertErr) return res.status(500).json({ error: insertErr.message });

  await recordAuditLog(
    req.session.staffUser,
    'EVENT_CREATED',
    `Event #${created.id}`,
    `Created "${created.title}" (${created.status}, capacity ${created.capacity})`
  );

  res.status(201).json({
    ...created,
    registered_count: 0,
    confirmed_count: 0,
    checked_in_count: 0,
    waitlist_count: 0,
    cancelled_count: 0,
    has_started: new Date() >= new Date(created.starts_at),
    no_shows_count: new Date() >= new Date(created.starts_at) ? 0 : null,
    spots_left: created.capacity,
    is_full: false,
  });
});

// 11. PATCH /api/staff/events/:eventId (Organizer only)
app.patch('/api/staff/events/:eventId', requireOrganizer, async (req, res) => {
  const eventId = Number(req.params.eventId);
  const title = (req.body.title || '').trim();
  const description = (req.body.description || '').trim();
  const venue = (req.body.venue || '').trim();
  const category = (req.body.category || 'WORKSHOP').trim().toUpperCase();
  const banner_theme = (req.body.banner_theme || 'sky').trim();
  const status = (req.body.status || 'Published').trim();
  const starts_at = req.body.starts_at;
  const ends_at = req.body.ends_at;
  const parsedCapacity = Number(req.body.capacity);

  if (!title || !description || !venue || !starts_at || !ends_at) {
    return res.status(400).json({ error: 'All event fields are required.' });
  }

  if (!['Draft', 'Published', 'Closed'].includes(status)) {
    return res.status(400).json({ error: 'Status must be Draft, Published, or Closed.' });
  }

  const startDate = new Date(starts_at);
  const endDate = new Date(ends_at);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return res.status(400).json({ error: 'Valid start and end times are required.' });
  }
  if (endDate <= startDate) {
    return res.status(400).json({ error: 'End time must be after start time.' });
  }

  if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
    return res.status(400).json({ error: 'Capacity must be at least 1.' });
  }

  const { count: activeCount, error: countErr } = await supabase
    .from('registrations')
    .select('*', { count: 'exact', head: true })
    .eq('event_id', eventId)
    .in('status', ['Confirmed', 'Checked in']);

  if (countErr) return res.status(500).json({ error: countErr.message });

  if (parsedCapacity < (activeCount || 0)) {
    return res.status(409).json({
      error: `Cannot lower capacity to ${parsedCapacity} because ${activeCount} ${
        activeCount === 1 ? 'person is' : 'people are'
      } already registered.`,
    });
  }

  const { data: updated, error: updateErr } = await supabase
    .from('events')
    .update({
      title,
      description,
      venue,
      category,
      banner_theme,
      starts_at,
      ends_at,
      capacity: parsedCapacity,
      status,
    })
    .eq('id', eventId)
    .select()
    .single();

  if (updateErr) return res.status(500).json({ error: updateErr.message });

  await recordAuditLog(
    req.session.staffUser,
    'EVENT_UPDATED',
    `Event #${updated.id}`,
    `Updated "${updated.title}" (${updated.status}, capacity ${updated.capacity})`
  );

  const registered_count = activeCount || 0;
  res.json({
    ...updated,
    registered_count,
    spots_left: Math.max(0, updated.capacity - registered_count),
    is_full: registered_count >= updated.capacity,
  });
});

// 12. POST /api/staff/registrations/:regId/promote (Organizer only + sends promotion email)
app.post('/api/staff/registrations/:regId/promote', requireOrganizer, async (req, res) => {
  const regId = Number(req.params.regId);

  const { data: reg, error: regErr } = await supabase
    .from('registrations')
    .select('*')
    .eq('id', regId)
    .maybeSingle();

  if (regErr) return res.status(500).json({ error: regErr.message });
  if (!reg) return res.status(404).json({ error: 'Registration not found.' });
  if (reg.status !== 'Waitlisted') {
    return res.status(400).json({ error: 'Only waitlisted attendees can be promoted.' });
  }

  const { data: firstInLine } = await supabase
    .from('registrations')
    .select('id')
    .eq('event_id', reg.event_id)
    .eq('status', 'Waitlisted')
    .order('registered_at', { ascending: true })
    .order('id', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!firstInLine || firstInLine.id !== reg.id) {
    return res.status(400).json({
      error: 'Only the #1 person on the waitlist can be promoted next.',
    });
  }

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('id', reg.event_id)
    .single();

  const { count: activeCount } = await supabase
    .from('registrations')
    .select('*', { count: 'exact', head: true })
    .eq('event_id', reg.event_id)
    .in('status', ['Confirmed', 'Checked in']);

  if ((activeCount || 0) >= (event?.capacity || 0)) {
    return res.status(409).json({
      error: 'No open spots available. Increase capacity or free a spot before promoting.',
    });
  }

  const { data: promoted, error: updateErr } = await supabase
    .from('registrations')
    .update({ status: 'Confirmed' })
    .eq('id', reg.id)
    .select()
    .single();

  if (updateErr) return res.status(500).json({ error: updateErr.message });

  await recordAuditLog(
    req.session.staffUser,
    'WAITLIST_PROMOTED',
    promoted.ticket_code,
    `Promoted ${promoted.full_name} from waitlist (Event #${promoted.event_id})`
  );

  // Module 15: Send waitlist promotion email with QR code
  const emailResult = await sendTicketEmail({
    type: 'promoted',
    registration: promoted,
    event,
  });

  res.json({
    ok: true,
    registration: promoted,
    email_preview_url: emailResult.previewUrl || null,
  });
});

// 13. POST /api/staff/registrations/:regId/cancel (Organizer only)
app.post('/api/staff/registrations/:regId/cancel', requireOrganizer, async (req, res) => {
  const regId = Number(req.params.regId);

  const { data: reg, error: regErr } = await supabase
    .from('registrations')
    .select('*')
    .eq('id', regId)
    .maybeSingle();

  if (regErr) return res.status(500).json({ error: regErr.message });
  if (!reg) return res.status(404).json({ error: 'Registration not found.' });

  if (reg.status === 'Checked in') {
    return res.status(409).json({
      error: 'Checked-in registrations cannot be cancelled.',
    });
  }

  if (reg.status === 'Cancelled') {
    return res.status(400).json({
      error: 'This registration is already cancelled.',
    });
  }

  const cancelled_at = new Date().toISOString();
  const { data: cancelled, error: updateErr } = await supabase
    .from('registrations')
    .update({ status: 'Cancelled', cancelled_at })
    .eq('id', reg.id)
    .select()
    .single();

  if (updateErr) return res.status(500).json({ error: updateErr.message });

  await recordAuditLog(
    req.session.staffUser,
    'REGISTRATION_CANCELLED',
    cancelled.ticket_code,
    `Cancelled registration for ${cancelled.full_name} (Event #${cancelled.event_id})`
  );

  res.json({ ok: true, registration: cancelled });
});

// 14. POST /api/staff/registrations/:regId/undo-checkin (both roles allowed; audited)
app.post('/api/staff/registrations/:regId/undo-checkin', requireStaff, async (req, res) => {
  const regId = Number(req.params.regId);

  const { data: reg, error: regErr } = await supabase
    .from('registrations')
    .select('*')
    .eq('id', regId)
    .maybeSingle();

  if (regErr) return res.status(500).json({ error: regErr.message });
  if (!reg) return res.status(404).json({ error: 'Registration not found.' });

  if (reg.status !== 'Checked in') {
    return res.status(400).json({
      error: 'Only checked-in attendees can have their check-in undone.',
    });
  }

  const { data: reverted, error: updateErr } = await supabase
    .from('registrations')
    .update({ status: 'Confirmed', checked_in_at: null })
    .eq('id', reg.id)
    .select()
    .single();

  if (updateErr) return res.status(500).json({ error: updateErr.message });

  await recordAuditLog(
    req.session.staffUser,
    'UNDO_CHECK_IN',
    reverted.ticket_code,
    `Undid check-in for ${reverted.full_name} (Event #${reverted.event_id})`
  );

  res.json({ ok: true, registration: reverted });
});

// 15. GET /api/staff/audit-logs (Organizer only)
app.get('/api/staff/audit-logs', requireOrganizer, async (req, res) => {
  const { data: logs, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) return res.status(500).json({ error: error.message });

  res.json({
    logs: logs || [],
    latest_email_preview_url: getLatestEmailPreview(),
  });
});

// Serve Vite production build & client-side routes
app.use(express.static(distPath));
app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API route not found' });
  }
  res.sendFile(path.join(distPath, 'index.html'));
});

seedDatabaseIfEmpty()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`CubeTech API (Supabase) running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize Supabase:', err.message);
    process.exit(1);
  });