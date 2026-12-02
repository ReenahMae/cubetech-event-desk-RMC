import React from 'react';
import {
  Calendar,
  Ticket,
  Lock,
  ArrowRight,
  QrCode,
  ClipboardList,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import CubeTechCube from './CubeTechCube.jsx';

export default function Navbar({ view, isStaffView, staffUser, navigate, onLogout }) {
  const isOrganizer = staffUser?.role === 'organizer';

  return (
    <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5">
      <div className="bg-white/95 backdrop-blur border border-slate-200/80 rounded-2xl shadow-sm px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('events', '/')}
          className="flex items-center gap-3 text-left"
        >
          <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center">
            <CubeTechCube className="w-6 h-6" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#0284C7] leading-tight">
              CubeTech Innovations
            </div>
            <div className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
              EVENT DESK
            </div>
          </div>
        </button>

        {!isStaffView ? (
          <nav className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('events', '/')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                view === 'events' || view === 'ticket'
                  ? 'bg-sky-50 text-[#0284C7]'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Events
            </button>
            <button
              type="button"
              onClick={() => navigate('lookup', '/lookup')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                view === 'lookup'
                  ? 'bg-sky-50 text-[#0284C7]'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Ticket className="w-3.5 h-3.5" />
              Find my ticket
            </button>
            <button
              type="button"
              onClick={() => {
                if (!staffUser) {
                  navigate('staff-login', '/staff/login');
                } else if (isOrganizer) {
                  navigate('staff-dashboard', '/staff/dashboard');
                } else {
                  navigate('staff-checkin', '/staff/checkin');
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#0077E6] hover:bg-[#0284C7] text-white shadow-sm transition"
            >
              <Lock className="w-3.5 h-3.5" />
              Staff portal
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </nav>
        ) : (
          <nav className="flex flex-wrap items-center gap-2">
            {isOrganizer && (
              <button
                type="button"
                onClick={() => navigate('staff-dashboard', '/staff/dashboard')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  view === 'staff-dashboard'
                    ? 'bg-sky-50 text-[#0284C7]'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Dashboard
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('staff-checkin', '/staff/checkin')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                view === 'staff-checkin'
                  ? 'bg-sky-50 text-[#0284C7]'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              Check-in Desk
            </button>

            <button
              type="button"
              onClick={() => navigate('staff-attendees', '/staff/attendees')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                view === 'staff-attendees'
                  ? 'bg-sky-50 text-[#0284C7]'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              Attendee List
            </button>

            {isOrganizer && (
              <>
                <button
                  type="button"
                  onClick={() => navigate('staff-events', '/staff/events')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    view === 'staff-events'
                      ? 'bg-sky-50 text-[#0284C7]'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Manage Events
                </button>

                <button
                  type="button"
                  onClick={() => navigate('staff-audit', '/staff/audit')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    view === 'staff-audit'
                      ? 'bg-sky-50 text-[#0284C7]'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Audit Log
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}