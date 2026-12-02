# CubeTech Event Desk

A full-stack event registration, QR ticketing, waitlist management, and door check-in web application built for **CubeTech Innovations**. Attendees can browse upcoming community events, reserve spots with duplicate-email and atomic capacity validation, retrieve or cancel scannable QR e-tickets, and receive email confirmations, while authenticated staff manage events, check-in queues, waitlists, and security audit logs.

**Live Demo:** https://cubetech-event-desk-rmc.onrender.com

## Features

- **Public Event Directory (`/`)**: Responsive 4-column event grid displaying event categories, schedules (`Asia/Manila`), venues, live spot counters, search filtering, and automatic **FULL** / waitlist handling.
- **Attendee Registration & Atomic Concurrency**: Collects attendee name, email, and 11-digit Philippine mobile number (`09XXXXXXXXX`), enforces one active registration per email per event, uses a PostgreSQL row-locked transaction (`FOR UPDATE`) to prevent last-spot race conditions, and issues cryptographically random HMAC-SHA256 signed ticket codes (e.g., `EVT1-XXXXXXXXXX-XXXXXXXX`).
- **QR E-Ticket, Lookup & Self-Cancellation (`/ticket`, `/lookup`)**: Generates a digital confirmation pass with a downloadable/printable QR code, allows attendees to retrieve passes via ticket code and email, and supports attendee self-cancellation to release spots back to the waitlist.
- **Waitlist & Automated Email Notifications**: Automatically places registrants on an ordered waitlist when an event reaches capacity, allows organizers to promote the `#1` waitlisted attendee, and sends formatted HTML emails with embedded QR codes via Nodemailer (Ethereal sandbox in testing) upon registration and waitlist promotion.
- **Camera QR Scanner & Door Check-In (`/staff/checkin`)**: Supports live unmirrored camera scanning (`html5-qrcode`) with snapshot verification, QR image file upload, manual ticket entry, atomic double-scan protection (`Checked in`, `Already checked in`, `Waitlisted`, `Cancelled`, or `Invalid ticket`), and check-in undo.
- **Organizer Dashboard, RBAC & Audit Log (`/staff/dashboard`, `/staff/events`, `/staff/audit`)**: Separates **Organizer** (`organizer`) and **Door Staff** (`door_staff`) permissions across both UI and Express middleware, tracks event attendance/no-show metrics, and logs all staff actions to a persistent `audit_logs` trail.

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, Lucide React, `html5-qrcode`, `qrcode`
- **Backend**: Node.js, Express 5, `express-session`, `express-rate-limit`, `bcryptjs`, `nodemailer`
- **Database**: Supabase (PostgreSQL) via `@supabase/supabase-js`
- **Hosting**: Render (HTTPS)

## Project Structure

```text
cubetech-event-desk-RMC/
├── server/
│   ├── db.js                  # Supabase client & initial database seeder
│   ├── index.js               # Express REST API, RBAC guards, rate limits & session auth
│   └── mailer.js              # Nodemailer QR ticket & waitlist promotion email service
├── src/
│   ├── components/
│   │   ├── common/            # Navbar, footer, QR renderer, and shared UI elements
│   │   ├── events/            # Event cards, grid view, details, and registration modal
│   │   ├── staff/             # Login, dashboard, QR camera scanner, attendees, events & audit log
│   │   └── tickets/           # QR ticket pass, lookup, and self-cancellation views
│   ├── services/
│   │   └── eventService.js    # Frontend API client
│   ├── App.jsx                # Client-side routing and role-aware view state
│   └── main.jsx               # React entry point
├── .env                       # Local environment variables (ignored by Git)
├── .env.example               # Environment variable template
└── package.json
```

## Getting Started

### 1. Prerequisites
- Node.js v20+ installed
- A [Supabase](https://supabase.com) project

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure the Supabase Schema
Open the **SQL Editor** in your Supabase dashboard and run:

```sql
CREATE TABLE IF NOT EXISTS events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code_prefix TEXT NOT NULL,
  category TEXT NOT NULL,
  banner_theme TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  venue TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  capacity INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'Published'
);

CREATE TABLE IF NOT EXISTS registrations (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile TEXT NOT NULL,
  ticket_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'Confirmed',
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  checked_in_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_registration_per_event
  ON registrations (event_id, LOWER(email))
  WHERE status <> 'Cancelled';

CREATE TABLE IF NOT EXISTS staff_users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'organizer'
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  staff_user_id BIGINT REFERENCES staff_users(id) ON DELETE SET NULL,
  staff_username TEXT NOT NULL,
  action TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION register_attendee_atomic(
  p_event_id BIGINT,
  p_full_name TEXT,
  p_email TEXT,
  p_mobile TEXT,
  p_ticket_code TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_event events%ROWTYPE;
  v_existing registrations%ROWTYPE;
  v_active_count INTEGER;
  v_assigned_status TEXT;
  v_inserted registrations%ROWTYPE;
  v_waitlist_pos INTEGER;
BEGIN
  SELECT * INTO v_event FROM events WHERE id = p_event_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Event not found.', 'code', 404);
  END IF;

  IF v_event.status <> 'Published' THEN
    RETURN jsonb_build_object('error', 'This event is not open for registration.', 'code', 409);
  END IF;

  SELECT * INTO v_existing
  FROM registrations
  WHERE event_id = p_event_id AND status <> 'Cancelled' AND LOWER(email) = LOWER(p_email)
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'error',
      CASE
        WHEN v_existing.status = 'Waitlisted' THEN 'This email is already on the waitlist for this event.'
        ELSE 'This email is already registered for this event.'
      END,
      'code', 409,
      'duplicate', true
    );
  END IF;

  SELECT COUNT(*) INTO v_active_count
  FROM registrations
  WHERE event_id = p_event_id AND status IN ('Confirmed', 'Checked in');

  v_assigned_status := CASE WHEN v_active_count >= v_event.capacity THEN 'Waitlisted' ELSE 'Confirmed' END;

  INSERT INTO registrations (event_id, full_name, email, mobile, ticket_code, status, registered_at, checked_in_at)
  VALUES (p_event_id, p_full_name, p_email, p_mobile, p_ticket_code, v_assigned_status, NOW(), NULL)
  RETURNING * INTO v_inserted;

  IF v_assigned_status = 'Waitlisted' THEN
    SELECT COUNT(*) INTO v_waitlist_pos
    FROM registrations
    WHERE event_id = p_event_id AND status = 'Waitlisted'
      AND (registered_at < v_inserted.registered_at OR (registered_at = v_inserted.registered_at AND id <= v_inserted.id));
  ELSE
    v_waitlist_pos := NULL;
  END IF;

  RETURN jsonb_build_object(
    'registration', to_jsonb(v_inserted),
    'event', to_jsonb(v_event),
    'waitlist_position', v_waitlist_pos
  );
END;
$$;

ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
```

### 4. Set Environment Variables
Create a **`.env`** file in the project root (see `.env.example`):

```env
SUPABASE_URL=[https://your-project-ref.supabase.co](https://your-project-ref.supabase.co)
SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret-key
SESSION_SECRET=cubetech-local-dev-secret
TICKET_HMAC_SECRET=cubetech-ticket-hmac-secret-2026
APP_BASE_URL=http://localhost:3001
PORT=3001
```

### 5. Run the Application
Start the Express API server (automatically seeds initial events and demo staff accounts on first run):
```bash
npm run server
```

In a second terminal, start the Vite frontend:
```bash
npm run dev
```

Open **`http://localhost:5173`** in your browser.

## Demo Staff Access

- **Staff Login URL**: `http://localhost:5173/staff/login` (or `https://cubetech-event-desk-rmc.onrender.com/staff/login`)

| Role | Username | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Organizer** | `doorstaff` | `cube2026` | Dashboard, Check-in Desk, Attendee List, Manage Events, Waitlist Promotion, Audit Log |
| **Door Staff** | `gatekeeper` | `cube2026` | Check-in Desk (camera/upload/manual) and Attendee List only |

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | List published events with live registration and waitlist counts |
| `POST` | `/api/events/:eventId/register` | Public | Atomically register an attendee (or waitlist when full) and send QR email |
| `POST` | `/api/tickets/lookup` | Public (Rate-limited) | Retrieve a ticket pass by ticket code and email |
| `POST` | `/api/tickets/cancel` | Public (Rate-limited) | Self-cancel a registration using ticket code and email |
| `POST` | `/api/staff/login` | Public | Authenticate staff credentials and start a session |
| `GET` | `/api/staff/me` | Staff | Return the currently authenticated staff user and role |
| `POST` | `/api/staff/logout` | Staff | Destroy the active staff session |
| `POST` | `/api/staff/checkin` | Staff (Rate-limited) | Atomically validate and check in a ticket for the active event |
| `POST` | `/api/staff/registrations/:regId/undo-checkin` | Staff | Revert a checked-in ticket back to `Confirmed` (audited) |
| `GET` | `/api/staff/events/:eventId/attendees` | Staff | Fetch event attendance totals and searchable roster |
| `GET` | `/api/staff/events` | Staff | List all events (`Draft`, `Published`, `Closed`) with metrics |
| `POST` | `/api/staff/events` | Organizer | Create a new event (audited) |
| `PATCH` | `/api/staff/events/:eventId` | Organizer | Update event details, capacity, or status (audited) |
| `POST` | `/api/staff/registrations/:regId/promote` | Organizer | Promote `#1` waitlisted attendee to `Confirmed` and send email (audited) |
| `POST` | `/api/staff/registrations/:regId/cancel` | Organizer | Cancel an attendee registration (audited) |
| `GET` | `/api/staff/audit-logs` | Organizer | Fetch recent staff audit logs and latest sandbox email preview link |