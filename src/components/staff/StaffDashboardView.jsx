import React, { useState } from 'react';
import { Calendar, Clock, MapPin, RefreshCw, ClipboardList, QrCode } from 'lucide-react';
import { formatCebuDate, formatCebuTime } from '../../utils/formatters.js';

export default function StaffDashboardView({ events, onRefresh, onNavigate }) {
  const [showClosed, setShowClosed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const visibleEvents = showClosed
    ? events
    : events.filter((ev) => ev.status !== 'Closed');

  const totals = visibleEvents.reduce(
    (acc, ev) => {
      acc.capacity += ev.capacity || 0;
      acc.confirmed += ev.confirmed_count || 0;
      acc.waitlisted += ev.waitlist_count || 0;
      acc.cancelled += ev.cancelled_count || 0;
      acc.checkedIn += ev.checked_in_count || 0;
      return acc;
    },
    { capacity: 0, confirmed: 0, waitlisted: 0, cancelled: 0, checkedIn: 0 }
  );

  const statusPill = (status) => {
    if (status === 'Published') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'Closed') return 'bg-slate-100 text-slate-600 border-slate-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#0077E6] mb-1">
              OPERATIONS OVERVIEW
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">Staff dashboard</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Live attendance breakdown across upcoming events. No-shows appear once an event
              starts.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showClosed}
                onChange={(e) => setShowClosed(e.target.checked)}
                className="rounded border-slate-300 text-[#0077E6] focus:ring-0"
              />
              Show closed events
            </label>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-7">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total Capacity
            </div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">{totals.capacity}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-100">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Confirmed
            </div>
            <div className="text-xl font-extrabold text-[#0077E6] mt-0.5">{totals.confirmed}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-100">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Waitlisted
            </div>
            <div className="text-xl font-extrabold text-amber-700 mt-0.5">{totals.waitlisted}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-red-50/60 border border-red-100">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Cancelled
            </div>
            <div className="text-xl font-extrabold text-red-600 mt-0.5">{totals.cancelled}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 col-span-2 sm:col-span-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Checked In
            </div>
            <div className="text-xl font-extrabold text-emerald-700 mt-0.5">{totals.checkedIn}</div>
          </div>
        </div>

        {/* Per-Event Breakdown Table */}
        <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Upcoming Event</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-3 text-center">Capacity</th>
                <th className="py-3 px-3 text-center">Confirmed</th>
                <th className="py-3 px-3 text-center">Waitlisted</th>
                <th className="py-3 px-3 text-center">Cancelled</th>
                <th className="py-3 px-3 text-center">Checked In</th>
                <th className="py-3 px-3 text-center">No-Shows</th>
                <th className="py-3 px-4 text-right">Quick Links</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {visibleEvents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No upcoming events found.
                  </td>
                </tr>
              ) : (
                visibleEvents.map((ev) => {
                  const hasStarted = new Date() >= new Date(ev.starts_at);
                  const noShows = hasStarted
                    ? Math.max(0, (ev.confirmed_count || 0) - (ev.checked_in_count || 0))
                    : null;

                  return (
                    <tr key={ev.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-[10px] font-bold text-[#0077E6]">
                          {ev.code_prefix} · {ev.category}
                        </div>
                        <div className="font-bold text-slate-900 text-sm">{ev.title}</div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            {formatCebuDate(ev.starts_at)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {formatCebuTime(ev.starts_at)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {ev.venue}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center border text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${statusPill(
                            ev.status
                          )}`}
                        >
                          {ev.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-center font-bold text-slate-800">
                        {ev.capacity}
                      </td>
                      <td className="py-3.5 px-3 text-center font-bold text-[#0077E6]">
                        {ev.confirmed_count || 0}
                      </td>
                      <td className="py-3.5 px-3 text-center font-bold text-amber-700">
                        {ev.waitlist_count || 0}
                      </td>
                      <td className="py-3.5 px-3 text-center font-bold text-red-600">
                        {ev.cancelled_count || 0}
                      </td>
                      <td className="py-3.5 px-3 text-center font-bold text-emerald-700">
                        {ev.checked_in_count || 0}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        {hasStarted ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-bold">
                            {noShows}
                          </span>
                        ) : (
                          <span
                            title="No-shows are shown after the event starts"
                            className="text-[11px] text-slate-400"
                          >
                            —
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onNavigate('staff-checkin', '/staff/checkin')}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-sky-50 hover:border-sky-200 hover:text-[#0077E6] text-slate-600 font-semibold inline-flex items-center gap-1"
                          >
                            <QrCode className="w-3 h-3" />
                            Desk
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate('staff-attendees', '/staff/attendees')}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-sky-50 hover:border-sky-200 hover:text-[#0077E6] text-slate-600 font-semibold inline-flex items-center gap-1"
                          >
                            <ClipboardList className="w-3 h-3" />
                            Roster
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}