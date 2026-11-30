# CubeTech Event Desk

A full-stack event registration, QR ticket lookup, and door check-in web application built for **CubeTech Innovations**. Attendees can browse upcoming community events, reserve spots with duplicate-email and capacity validation, and retrieve scannable QR e-tickets, while event staff can authenticate to manage live check-ins and monitor attendance rosters.

## Features

- **Public Event Directory (`/`)**: Responsive 4-column event grid displaying event categories, schedules (Asia/Manila), venues, live spot counters, search filtering, and automatic **FULL** state handling.
- **Attendee Registration & Validation**: Collects attendee name, email, and 11-digit Philippine mobile number (`09XXXXXXXXX`), blocks duplicate registrations per event, enforces seat capacity limits, and generates unique prefixed ticket codes (e.g., `EVT1-XXXXXX`).
- **QR E-Ticket & Ticket Lookup (`/ticket`, `/lookup`)**: Generates a digital confirmation pass with a scannable QR code and allows attendees to retrieve existing passes anytime using their ticket code and registered email address.
- **Staff Authentication & Door Check-In (`/staff/login`, `/staff/checkin`)**: Session-protected staff portal supporting event switching, instant ticket validation (`Checked in`, `Already checked in`, or `Invalid ticket`), and a searchable live attendee roster.

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, Lucide React, `qrcode`
- **Backend**: Node.js, Express 5, `express-session`, `bcryptjs`
- **Database**: Supabase (PostgreSQL) via `@supabase/supabase-js`

## Project Structure

```text
cubetech-event-desk-RMC/
├── server/
│   ├── db.js                  # Supabase client & initial database seeder
│   └── index.js               # Express REST API & session authentication
├── src/
│   ├── components/
│   │   ├── common/            # Navbar, footer, and shared UI elements
│   │   ├── events/            # Event cards, grid view, and registration modal
│   │   ├── staff/             # Staff login, check-in desk, and attendee list
│   │   └── tickets/           # QR ticket pass and ticket lookup views
│   ├── services/
│   │   └── eventService.js    # Frontend API client
│   ├── App.jsx                # Client-side routing and view state
│   └── main.jsx               # React entry point
├── .env                       # Local environment variables (ignored by Git)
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
  checked_in_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS registrations_event_email_unique
  ON registrations (event_id, LOWER(email));

CREATE TABLE IF NOT EXISTS staff_users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Organizer'
);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_users ENABLE ROW LEVEL SECURITY;
```

### 4. Set Environment Variables
Create a **`.env`** file in the project root:

```env
SUPABASE_URL=[https://your-project-ref.supabase.co](https://your-project-ref.supabase.co)
SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret-key
SESSION_SECRET=cubetech-local-dev-secret
PORT=3001
```

### 5. Run the Application
Start the Express API server (automatically seeds initial events and the demo staff account on first run):
```bash
npm run server
```

In a second terminal, start the Vite frontend:
```bash
npm run dev
```

Open **`http://localhost:5173`** in your browser.

## Demo Staff Access

- **URL**: `http://localhost:5173/staff/login`
- **Username**: `doorstaff`
- **Password**: `cube2026`

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | List published events with live registration counts |
| `POST` | `/api/events/:eventId/register` | Public | Register an attendee and generate a unique ticket code |
| `POST` | `/api/tickets/lookup` | Public | Retrieve a ticket pass by ticket code and email |
| `POST` | `/api/staff/login` | Public | Authenticate staff credentials and start a session |
| `GET` | `/api/staff/me` | Staff | Return the currently authenticated staff user |
| `POST` | `/api/staff/logout` | Staff | Destroy the active staff session |
| `POST` | `/api/staff/checkin` | Staff | Validate and check in a ticket for the active event |
| `GET` | `/api/staff/events/:eventId/attendees` | Staff | Fetch event attendance totals and searchable roster |
**Live Demo:** https://cubetech-event-desk-rmc.onrender.com