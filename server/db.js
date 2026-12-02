import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

export async function seedDatabaseIfEmpty() {
  // 1. Seed default Organizer account (doorstaff / cube2026) and Door Staff account (gatekeeper / cube2026)
  const { count: staffCount, error: staffErr } = await supabase
    .from('staff_users')
    .select('*', { count: 'exact', head: true });

  if (staffErr) throw staffErr;

  if (staffCount === 0) {
    const password_hash = bcrypt.hashSync('cube2026', 10);
    const { error } = await supabase.from('staff_users').insert([
      {
        name: 'Demo Organizer',
        username: 'doorstaff',
        password_hash,
        role: 'organizer',
      },
      {
        name: 'Gate Check-in Staff',
        username: 'gatekeeper',
        password_hash,
        role: 'door_staff',
      },
    ]);
    if (error) throw error;
  } else {
    // Ensure a door_staff account exists alongside existing organizer accounts
    const { data: gateUser } = await supabase
      .from('staff_users')
      .select('id')
      .eq('username', 'gatekeeper')
      .maybeSingle();

    if (!gateUser) {
      const password_hash = bcrypt.hashSync('cube2026', 10);
      const { error } = await supabase.from('staff_users').insert({
        name: 'Gate Check-in Staff',
        username: 'gatekeeper',
        password_hash,
        role: 'door_staff',
      });
      if (error) throw error;
    }
  }

  // 2. Seed initial events and sample tickets
  const { count: eventCount, error: eventErr } = await supabase
    .from('events')
    .select('*', { count: 'exact', head: true });

  if (eventErr) throw eventErr;

  if (eventCount === 0) {
    const today = new Date().toISOString().split('T')[0];
    const plusDays = (n) => {
      const d = new Date();
      d.setDate(d.getDate() + n);
      return d.toISOString().split('T')[0];
    };

    const { data: insertedEvents, error: insertEventsErr } = await supabase
      .from('events')
      .insert([
        {
          code_prefix: 'EVT1',
          category: 'WORKSHOP',
          banner_theme: 'sky',
          title: 'Full-Stack React & Supabase Sprint',
          description: 'Build and deploy a live event check-in API with React, Express, and Supabase.',
          venue: 'CubeTech Hub, IT Park, Cebu City',
          starts_at: `${today}T17:30:00+08:00`,
          ends_at: `${today}T20:00:00+08:00`,
          capacity: 30,
          status: 'Published',
        },
        {
          code_prefix: 'EVT2',
          category: 'DESIGN LAB',
          banner_theme: 'pink',
          title: 'Clean UI Systems & Design Tokens',
          description: 'Hands-on session on Tailwind CSS spacing, typography, and accessible components.',
          venue: 'CubeTech Studio, Cebu Business Park',
          starts_at: `${plusDays(7)}T13:00:00+08:00`,
          ends_at: `${plusDays(7)}T16:00:00+08:00`,
          capacity: 20,
          status: 'Published',
        },
        {
          code_prefix: 'EVT3',
          category: 'FULL',
          banner_theme: 'indigo',
          title: 'API Security & Auth Fundamentals',
          description: 'Practical walkthrough on session cookies, role guards, and protecting backend keys.',
          venue: 'Main Briefing Room, CubeTech Cebu',
          starts_at: `${plusDays(14)}T10:00:00+08:00`,
          ends_at: `${plusDays(14)}T12:00:00+08:00`,
          capacity: 2,
          status: 'Published',
        },
        {
          code_prefix: 'EVT4',
          category: 'COMMUNITY',
          banner_theme: 'emerald',
          title: 'Cebu Dev & Tech Career Roundtable',
          description: 'Portfolio reviews, internship readiness tips, and networking with local engineers.',
          venue: 'CubeTech Commons, Lahug, Cebu City',
          starts_at: `${plusDays(21)}T14:00:00+08:00`,
          ends_at: `${plusDays(21)}T17:00:00+08:00`,
          capacity: 25,
          status: 'Published',
        },
      ])
      .select();

    if (insertEventsErr) throw insertEventsErr;

    const ev1 = insertedEvents.find((e) => e.code_prefix === 'EVT1');
    const ev3 = insertedEvents.find((e) => e.code_prefix === 'EVT3');
    const now = new Date().toISOString();

    if (ev1 && ev3) {
      const { error: regErr } = await supabase.from('registrations').insert([
        {
          event_id: ev1.id,
          full_name: 'Marco Reyes',
          email: 'marco.reyes@example.com',
          mobile: '09171234501',
          ticket_code: 'EVT1-SAMPLE1',
          status: 'Confirmed',
          registered_at: now,
          checked_in_at: null,
        },
        {
          event_id: ev3.id,
          full_name: 'Camille Santos',
          email: 'camille.santos@example.com',
          mobile: '09171234502',
          ticket_code: 'EVT3-SAMPLE2',
          status: 'Confirmed',
          registered_at: now,
          checked_in_at: null,
        },
        {
          event_id: ev3.id,
          full_name: 'Jomar Lim',
          email: 'jomar.lim@example.com',
          mobile: '09171234503',
          ticket_code: 'EVT3-SAMPLE3',
          status: 'Confirmed',
          registered_at: now,
          checked_in_at: null,
        },
      ]);
      if (regErr) throw regErr;
    }
  }
}