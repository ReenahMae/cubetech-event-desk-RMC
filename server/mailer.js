import nodemailer from 'nodemailer';
import QRCode from 'qrcode';

let cachedTransporter = null;
let isEthereal = false;
let latestPreviewUrl = null;

export function getLatestEmailPreview() {
  return latestPreviewUrl;
}

async function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    isEthereal = false;
    return cachedTransporter;
  }

  // Zero-config sandbox fallback using Ethereal Email
  const testAccount = await nodemailer.createTestAccount();
  cachedTransporter = nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
  isEthereal = true;
  console.log(`[Mailer] Ethereal sandbox ready (${testAccount.user})`);
  return cachedTransporter;
}

function formatCebu(isoString) {
  try {
    return new Intl.DateTimeFormat('en-PH', {
      timeZone: 'Asia/Manila',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export async function sendTicketEmail({
  type = 'registration', // 'registration' | 'promoted'
  registration,
  event,
  waitlistPosition = null,
}) {
  try {
    const transporter = await getTransporter();
    const baseUrl = process.env.APP_BASE_URL || 'http://localhost:3001';
    const lookupUrl = `${baseUrl}/ticket`;
    const isWaitlisted = registration.status === 'Waitlisted';

    const qrPngBuffer = await QRCode.toBuffer(registration.ticket_code, {
      width: 240,
      margin: 2,
    });

    const subject =
      type === 'promoted'
        ? `Seat Confirmed: ${event.title} (${registration.ticket_code})`
        : isWaitlisted
        ? `Waitlist #${waitlistPosition || ''}: ${event.title}`
        : `Your QR Ticket: ${event.title} (${registration.ticket_code})`;

    const badgeText =
      type === 'promoted'
        ? 'PROMOTED TO CONFIRMED'
        : isWaitlisted
        ? `WAITLISTED (#${waitlistPosition || '?'})`
        : 'CONFIRMED TICKET';

    const introText =
      type === 'promoted'
        ? `Great news, <strong>${registration.full_name}</strong>! A spot opened up and your registration for <strong>${event.title}</strong> is now <strong>Confirmed</strong>.`
        : isWaitlisted
        ? `Hi <strong>${registration.full_name}</strong>, <strong>${event.title}</strong> is currently full, so you have been placed at <strong>#${waitlistPosition || '?'}</strong> on the waitlist.`
        : `Hi <strong>${registration.full_name}</strong>, you are registered for <strong>${event.title}</strong>. Present this QR code at the door for check-in.`;

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;color:#0f172a;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;color:#0077E6;text-transform:uppercase;">
          CUBETECH EVENT DESK · ${badgeText}
        </div>
        <h2 style="margin:8px 0 12px;font-size:20px;">${event.title}</h2>
        <p style="font-size:14px;line-height:1.5;color:#334155;">${introText}</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin:16px 0;font-size:13px;line-height:1.6;">
          <div><strong>Date &amp; Time (Cebu):</strong> ${formatCebu(event.starts_at)}</div>
          <div><strong>Venue:</strong> ${event.venue}</div>
          <div><strong>Ticket Code:</strong> <span style="font-family:monospace;font-weight:700;color:#0077E6;">${registration.ticket_code}</span></div>
        </div>
        ${
          !isWaitlisted
            ? `<div style="text-align:center;margin:20px 0;">
                <img src="cid:ticket-qr-cid" alt="QR Code" style="width:180px;height:180px;border:1px solid #cbd5e1;border-radius:12px;padding:8px;background:#fff;" />
              </div>`
            : ''
        }
        <p style="font-size:13px;color:#475569;">
          View or manage your ticket anytime at <a href="${lookupUrl}" style="color:#0077E6;font-weight:600;">${lookupUrl}</a> using your email and ticket code.
        </p>
      </div>
    `;

    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM || '"CubeTech Event Desk" <noreply@cubetech.local>',
      to: registration.email,
      subject,
      html,
      attachments: !isWaitlisted
        ? [
            {
              filename: `${registration.ticket_code}.png`,
              content: qrPngBuffer,
              cid: 'ticket-qr-cid',
            },
          ]
        : [],
    });

    if (isEthereal) {
      const preview = nodemailer.getTestMessageUrl(info);
      if (preview) {
        latestPreviewUrl = preview;
        console.log(`[Mailer] Sandbox email sent -> ${preview}`);
      }
    }
    return { sent: true, previewUrl: latestPreviewUrl };
  } catch (err) {
    console.error('[Mailer] Email send failed:', err.message);
    return { sent: false, error: err.message };
  }
}