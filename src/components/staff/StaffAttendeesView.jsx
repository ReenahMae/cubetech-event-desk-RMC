import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { getEventAttendees } from '../../services/eventService.js';
import { formatCebuDateTime, formatCebuTime } from '../../utils/formatters.js';

export default function StaffAttendeesView({ events }) {
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id || '');
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!selectedEventId && events.length > 0) {
      setSelectedEventId(events[0].id);
    }
  }, [events, selectedEventId]);

  useEffect(() => {
    if (!selectedEventId) return;
    setLoading(true);
    getEventAttendees(selectedEventId, search).then((json) => {
      setData(json);
      setLoading(false);
    });
  }, [selectedEventId, search]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#0077E6] mb-1">
            EVENT ROSTER
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Attendee list</h1>
        </div>

        {data && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-sky-50 border border-sky-100">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Registered / Capacity
              </div>
              <div className="text-base font-extrabold text-[#0077E6]">
                {data.totals.registered} / {data.totals.capacity}
              </div>
            </div>

            <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-100">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Checked in / Registered
              </div>
              <div className="text-base font-extrabold text-emerald-700">
                {data.totals.checked_in} / {data.totals.registered}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <select
          value={selectedEventId}
          onChange={(e) => setSelectedEventId(e.target.value)}
          className="sm:w-72 px-3.5 py-2.5 text-xs font-semibold bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-[#0077E6]"
        >
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title}
            </option>
          ))}
        </select>

        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by attendee name or ticket code..."
            className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#0077E6]"
          />
        </div>
      </div>

      <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Mobile</th>
              <th className="py-3 px-4">Ticket Code</th>
              <th className="py-3 px-4">Registered At (Cebu)</th>
              <th className="py-3 px-4">Checked-In Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">
                  Loading registrations...
                </td>
              </tr>
            ) : data?.attendees?.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">
                  No matching registrations found.
                </td>
              </tr>
            ) : (
              data?.attendees?.map((att) => (
                <tr key={att.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-slate-900">{att.full_name}</td>
                  <td className="py-3 px-4 text-slate-600">{att.email}</td>
                  <td className="py-3 px-4 font-mono text-slate-600">{att.mobile}</td>
                  <td className="py-3 px-4">
                    <span className="font-mono font-bold text-[#0077E6] bg-sky-50 px-2 py-0.5 rounded">
                      {att.ticket_code}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-500">
                    {formatCebuDateTime(att.registered_at)}
                  </td>
                  <td className="py-3 px-4">
                    {att.status === 'Checked in' ? (
                      <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                        Checked in · {formatCebuTime(att.checked_in_at)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center bg-slate-100 text-slate-600 text-[11px] font-medium px-2.5 py-0.5 rounded-full">
                        Not checked in
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}