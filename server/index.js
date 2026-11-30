import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import session from 'express-session';
import bcrypt from 'bcryptjs';
import { supabase, seedDatabaseIfEmpty } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.join(__dirname, '..', 'dist');

const app = express();
const PORT = process.env.PORT || 3001;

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

function requireStaff(req, res, next) {
  if (!req.session?.staffUser) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

// 1. GET /api/events
app.get('/api/events', async (req, res) => {
  const { data: events, error: eventsErr } = await supabase
    .from('events')
    .select('*')
    .order('id', { ascending: true });

  if (eventsErr) {
    return res.status(500).json({ error: eventsErr.message });
  }

  const { data: activeRegs, error: regsErr } = await supabase
    .from('registrations')
    .select('event_id')
    .in('status', ['Confirmed', 'Checked in']);

  if (regsErr) {
    return res.status(500).json({ error: regsErr.message });
  }

  const countByEvent = {};
  for (const r of activeRegs) {
    countByEvent[r.event_id] = (countByEvent[r.event_id] || 0) + 1;
  }

  const enriched = events.map((ev) => {
    const registered_count = countByEvent[ev.id] || 0;
    return {
      ...ev,
      registered_count,
      spots_left: Math.max(0, ev.capacity - registered_count),
      is_full: registered_count >= ev.capacity,
    };
  });

  res.json(enriched);
});

// 2. POST /api/events/:eventId/register
app.post('/api/events/:eventId/register', async (req, res) => {
  const eventId = Number(req.params.eventId);
  const full_name = (req.body.full_name || '').trim();
  const email = (req.body.email || '').trim();
  const mobile = (req.body.mobile || '').trim();

  if (!full_name || !email || !mobile) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const { data: event, error: eventErr } = await supabase
    .from('events')
    .select('*')
    .eq('id', eventId)
    .maybeSingle();

  if (eventErr) return res.status(500).json({ error: eventErr.message });
  if (!event) return res.status(404).json({ error: 'Event not found.' });

  // Check duplicate email for this event
  const { data: existingRegs } = await supabase
    .from('registrations')
    .select('id, email')
    .eq('event_id', eventId);

  const dup = (existingRegs || []).find(
    (r) => r.email.toLowerCase() === email.toLowerCase()
  );
  if (dup) {
    return res.status(409).json({
      error: 'This email is already registered for this event.',
      fieldErrors: { email: 'This email is already registered for this event.' },
    });
  }

  // Check capacity
  const { count: activeCount } = await supabase
    .from('registrations')
    .select('*', { count: 'exact', head: true })
    .eq('event_id', eventId)
    .in('status', ['Confirmed', 'Checked in']);

  if ((activeCount || 0) >= event.capacity) {
    return res.status(409).json({
      error: 'Sorry, this event has just reached full capacity.',
    });
  }

  const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  const ticket_code = `${event.code_prefix}-${randomCode}`;
  const registered_at = new Date().toISOString();

  const { data: newReg, error: insertErr } = await supabase
    .from('registrations')
    .insert({
      event_id: eventId,
      full_name,
      email,
      mobile,
      ticket_code,
      status: 'Confirmed',
      registered_at,
      checked_in_at: null,
    })
    .select()
    .single();

  if (insertErr) {
    if (insertErr.code === '23505') {
      return res.status(409).json({
        error: 'This email is already registered for this event.',
        fieldErrors: { email: 'This email is already registered for this event.' },
      });
    }
    return res.status(500).json({ error: insertErr.message });
  }

  res.status(201).json({ ...newReg, event });
});

// 3. POST /api/tickets/lookup
app.post('/api/tickets/lookup', async (req, res) => {
  const ticket_code = (req.body.ticket_code || '').trim().toUpperCase();
  const email = (req.body.email || '').trim().toLowerCase();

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

  res.json({ ...reg, event });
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
    role: staff.role,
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

// 7. POST /api/staff/checkin
app.post('/api/staff/checkin', requireStaff, async (req, res) => {
  const event_id = Number(req.body.event_id);
  const ticket_code = (req.body.ticket_code || '').trim().toUpperCase();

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

  if (reg.status === 'Checked in') {
    return res.json({
      result: 'already_checked_in',
      message: 'Already checked in',
      attendee_name: reg.full_name,
      ticket_code: reg.ticket_code,
      checked_in_at: reg.checked_in_at,
    });
  }

  const checked_in_at = new Date().toISOString();
  const { error: updateErr } = await supabase
    .from('registrations')
    .update({ status: 'Checked in', checked_in_at })
    .eq('id', reg.id);

  if (updateErr) return res.status(500).json({ error: updateErr.message });

  res.json({
    result: 'checked_in',
    message: 'Checked in',
    attendee_name: reg.full_name,
    ticket_code: reg.ticket_code,
    checked_in_at,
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
  const attendees = q
    ? all.filter(
        (r) =>
          r.full_name.toLowerCase().includes(q) ||
          r.ticket_code.toLowerCase().includes(q)
      )
    : all;

  res.json({
    event,
    totals: {
      registered: all.filter((r) => ['Confirmed', 'Checked in'].includes(r.status)).length,
      capacity: event?.capacity || 0,
      checked_in: all.filter((r) => r.status === 'Checked in').length,
    },
    attendees,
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