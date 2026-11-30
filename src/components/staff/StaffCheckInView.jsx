import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { checkInTicket } from '../../services/eventService.js';
import { formatCebuDate, formatCebuTime, formatCebuDateTime } from '../../utils/formatters.js';

export default function StaffCheckInView({ events, staffUser }) {
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id || '');
  const [ticketCode, setTicketCode] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!selectedEventId && events.length > 0) {
      setSelectedEventId(events[0].id);
    }
  }, [events, selectedEventId]);

  const handleCheckIn = async (e) => {
    e.preventDefault();
    if (!ticketCode.trim()) return;
    setSubmitting(true);
    try {
      const outcome = await checkInTicket({
        event_id: Number(selectedEventId),
        ticket_code: ticketCode.trim(),
      });
      setScanResult(outcome);
      setTicketCode('');
      inputRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-7">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#0077E6]">
            DOOR CHECK-IN DESK
          </div>
          <span className="text-[11px] text-slate-400">Signed in as {staffUser.username}</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-1">Check in attendees</h1>
        <p className="text-xs text-slate-500 mb-6">
          Select the active event, then scan or type the attendee's ticket code.
        </p>

        <form onSubmit={handleCheckIn} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Active event
            </label>
            <select
              value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                setScanResult(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0077E6]"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} ({formatCebuDate(ev.starts_at)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ticket code</label>
            <div className="flex gap-2">
              <input
                ref={inputRef}
                autoFocus
                type="text"
                value={ticketCode}
                onChange={(e) => setTicketCode(e.target.value.toUpperCase())}
                placeholder="EVT1-SAMPLE1"
                className="flex-1 px-4 py-3 text-base font-mono uppercase rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0077E6]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-3 rounded-xl bg-[#0077E6] hover:bg-[#0284C7] text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm"
              >
                Check in
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </form>

        {scanResult && (
          <div className="mt-6" role="status" aria-live="polite">
            {scanResult.result === 'checked_in' && (
              <div className="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-500 text-emerald-950 flex items-start gap-3.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-base font-extrabold text-emerald-800">
                    Checked in — {scanResult.attendee_name}
                  </div>
                  <div className="text-xs text-emerald-700 mt-0.5">
                    Ticket <span className="font-mono font-bold">{scanResult.ticket_code}</span>{' '}
                    verified at {formatCebuTime(scanResult.checked_in_at)} (Cebu time).
                  </div>
                </div>
              </div>
            )}

            {scanResult.result === 'already_checked_in' && (
              <div className="p-5 rounded-2xl bg-amber-50 border-2 border-amber-400 text-amber-950 flex items-start gap-3.5">
                <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-base font-extrabold text-amber-800">
                    Already checked in — {scanResult.attendee_name}
                  </div>
                  <div className="text-xs text-amber-800 mt-0.5">
                    First checked in at{' '}
                    <strong>{formatCebuDateTime(scanResult.checked_in_at)}</strong> (Cebu time).
                  </div>
                </div>
              </div>
            )}

            {scanResult.result === 'invalid' && (
              <div className="p-5 rounded-2xl bg-red-50 border-2 border-red-500 text-red-950 flex items-start gap-3.5">
                <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-base font-extrabold text-red-800">Invalid ticket</div>
                  <div className="text-xs text-red-700 mt-0.5">{scanResult.detail}</div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}