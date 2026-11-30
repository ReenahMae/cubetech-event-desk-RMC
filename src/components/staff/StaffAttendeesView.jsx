import React, { useEffect, useState } from 'react';
import { Search, ArrowUpCircle, XCircle, Download, RotateCcw } from 'lucide-react';
import {
  getEventAttendees,
  promoteWaitlistAttendee,
  cancelRegistrationByStaff,
  undoCheckIn,
} from '../../services/eventService.js';
import { formatCebuDateTime, formatCebuTime } from '../../utils/formatters.js';

export default function StaffAttendeesView({ events, onRefresh }) {
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id || '');
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  useEffect(() => {
    if (!selectedEventId && events.length > 0) {
      setSelectedEventId(events[0].id);
    }
  }, [events, selectedEventId]);

  const fetchRoster = async () => {
    if (!selectedEventId) return;
    setLoading(true);
    try {
      const json = await getEventAttendees(selectedEventId, search);
      setData(json);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoster();
  }, [selectedEventId, search]);

  const handlePromote = async (attId) => {
    setActionError('');
    setActionNotice('');
    setBusyId(attId);
    try {
      await promoteWaitlistAttendee(attId);
      await fetchRoster();
      if (onRefresh) await onRefresh();
    } catch (err) {
      setActionError(err?.error || 'Could not promote attendee.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (att) => {
    setActionError('');
    setActionNotice('');
    setBusyId(att.id);
    try {
      await cancelRegistrationByStaff(att.id);
      await fetchRoster();
      if (onRefresh) await onRefresh();
    } catch (err) {
      setActionError(err?.error || 'Could not cancel registration.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUndoCheckIn = async (att) => {
    setActionError('');
    setActionNotice('');
    setBusyId(att.id);
    try {
      await undoCheckIn(att.id);
      await fetchRoster();
      if (onRefresh) await onRefresh();
      setActionNotice(`Undid check-in for ${att.full_name} (${att.ticket_code}).`);
    } catch (err) {
      setActionError(err?.error || 'Could not undo check-in.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = async () => {
    if (!selectedEventId) return;
    setExporting(true);
    try {
      const fullRoster = search.trim()
        ? await getEventAttendees(selectedEventId, '')
        : data;
      const rows = fullRoster?.attendees || [];
      const ev = fullRoster?.event;

      const escapeCsv = (val) => {
        const str = val == null ? '' : String(val);
        return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
      };

      const headers = [
        'Ticket Code',
        'Full Name',
        'Email',
        'Mobile',
        'Status',
        'Waitlist Position',
        'Registered At (Cebu)',
        'Checked In At (Cebu)',
        'Cancelled At (Cebu)',
      ];

      const lines = [
        headers.join(','),
        ...rows.map((r) =>
          [
            r.ticket_code,
            r.full_name,
            r.email,
            r.mobile,
            r.status,
            r.waitlist_position || '',
            r.registered_at ? formatCebuDateTime(r.registered_at) : '',
            r.checked_in_at ? formatCebuDateTime(r.checked_in_at) : '',
            r.cancelled_at ? formatCebuDateTime(r.cancelled_at) : '',
          ]
            .map(escapeCsv)
            .join(',')
        ),
      ];

      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const slug = (ev?.title || 'event')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${ev?.code_prefix || 'EVT'}-${slug}-attendees.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const hasOpenSpot = data ? data.totals.registered < data.totals.capacity : false;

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

            <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-100">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Waitlisted
              </div>
              <div className="text-base font-extrabold text-amber-700">
                {data.totals.waitlisted || 0}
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

      {actionError && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {actionError}
        </div>
      )}

      {actionNotice && (
        <div className="mb-4 p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-[#0077E6]">
          {actionNotice}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <select
          value={selectedEventId}
          onChange={(e) => {
            setSelectedEventId(e.target.value);
            setActionError('');
            setActionNotice('');
          }}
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

        <button
          type="button"
          disabled={exporting || !data}
          onClick={handleExportCsv}
          className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 shrink-0 transition"
        >
          <Download className="w-3.5 h-3.5 text-[#0077E6]" />
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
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
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
                  Loading registrations...
                </td>
              </tr>
            ) : data?.attendees?.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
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
                    ) : att.status === 'Waitlisted' ? (
                      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                        Waitlisted · #{att.waitlist_position}
                      </span>
                    ) : att.status === 'Cancelled' ? (
                      <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 border border-red-200 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                        Cancelled
                      </span>
                    ) : (
                      <span className="inline-flex items-center bg-slate-100 text-slate-600 text-[11px] font-medium px-2.5 py-0.5 rounded-full">
                        Not checked in
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {att.status === 'Checked in' && (
                        <button
                          type="button"
                          disabled={busyId === att.id}
                          onClick={() => handleUndoCheckIn(att)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-amber-50 hover:border-amber-200 hover:text-amber-800 text-slate-600 text-[11px] font-semibold inline-flex items-center gap-1 transition"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          {busyId === att.id ? 'Undoing...' : 'Undo check-in'}
                        </button>
                      )}

                      {att.status === 'Waitlisted' && att.waitlist_position === 1 && (
                        <button
                          type="button"
                          disabled={!hasOpenSpot || busyId === att.id}
                          onClick={() => handlePromote(att.id)}
                          title={
                            hasOpenSpot
                              ? 'Promote #1 waitlisted attendee to confirmed'
                              : 'Increase capacity or cancel a registration first'
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#0077E6] hover:bg-[#0284C7] disabled:bg-slate-200 disabled:text-slate-400 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition"
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                          {busyId === att.id ? 'Working...' : 'Promote'}
                        </button>
                      )}

                      {(att.status === 'Confirmed' || att.status === 'Waitlisted') && (
                        <button
                          type="button"
                          disabled={busyId === att.id}
                          onClick={() => handleCancel(att)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-slate-600 text-[11px] font-semibold inline-flex items-center gap-1 transition"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      )}
                    </div>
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