import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Users,
  RotateCcw,
} from 'lucide-react';
import {
  checkInTicket,
  getEventAttendees,
  undoCheckIn,
} from '../../services/eventService.js';
import { formatCebuDate, formatCebuTime, formatCebuDateTime } from '../../utils/formatters.js';
import QrCameraScanner from './QrCameraScanner.jsx';

export default function StaffCheckInView({ events, staffUser, onRefresh }) {
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id || '');
  const [ticketCode, setTicketCode] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [totals, setTotals] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanBusy, setScanBusy] = useState(false);
  const inputRef = useRef(null);
  const resetTimerRef = useRef(null);

  useEffect(() => {
    if (!selectedEventId && events.length > 0) {
      setSelectedEventId(events[0].id);
    }
  }, [events, selectedEventId]);

  useEffect(() => {
    if (!selectedEventId) return;
    getEventAttendees(selectedEventId)
      .then((res) => setTotals(res.totals))
      .catch(() => setTotals(null));
  }, [selectedEventId]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const processTicketCode = async (rawCode, fromScanner = false) => {
    const cleanCode = (rawCode || '').trim().toUpperCase();
    if (!cleanCode || submitting) return;

    setSubmitting(true);
    if (fromScanner) {
      setScanBusy(true);
      setTicketCode(cleanCode);
    }

    try {
      const outcome = await checkInTicket({
        event_id: Number(selectedEventId),
        ticket_code: cleanCode,
      });
      setScanResult(outcome);
      if (outcome.totals) {
        setTotals(outcome.totals);
      }
      if (outcome.result === 'checked_in' && onRefresh) {
        onRefresh();
      }
      if (!fromScanner) {
        setTicketCode('');
        inputRef.current?.focus();
      }
    } finally {
      setSubmitting(false);
      if (fromScanner) {
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
        resetTimerRef.current = setTimeout(() => {
          setTicketCode('');
          setScanResult(null);
          setScanBusy(false);
        }, 5000);
      }
    }
  };

  const handleCheckIn = async (e) => {
    e.preventDefault();
    await processTicketCode(ticketCode, false);
  };

  const handleUndo = async () => {
    if (!scanResult?.registration_id) return;
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    setUndoing(true);
    try {
      await undoCheckIn(scanResult.registration_id);
      const updated = await getEventAttendees(selectedEventId);
      setTotals(updated.totals);
      setTicketCode('');
      setScanResult({
        result: 'undone',
        attendee_name: scanResult.attendee_name,
        ticket_code: scanResult.ticket_code,
      });
      if (onRefresh) onRefresh();
      if (cameraOpen) {
        resetTimerRef.current = setTimeout(() => {
          setScanResult(null);
          setScanBusy(false);
        }, 5000);
      } else {
        setScanBusy(false);
        inputRef.current?.focus();
      }
    } finally {
      setUndoing(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#0077E6]">
            DOOR CHECK-IN DESK
          </div>
          <span className="text-[11px] text-slate-400">Signed in as {staffUser.username}</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-1">
          <h1 className="text-2xl font-extrabold text-slate-900">Check in attendees</h1>

          {totals && (
            <div
              aria-live="polite"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold"
            >
              <Users className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                {totals.checked_in} / {totals.registered} checked in
              </span>
            </div>
          )}
        </div>

        <p className="text-xs text-slate-500 mb-5">
          Select the active event, then scan or upload a QR ticket image or type the code manually.
        </p>

        <div className="mb-5">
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

        <QrCameraScanner
          cameraOpen={cameraOpen}
          busy={scanBusy}
          onToggleCamera={() => {
            if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
            setScanBusy(false);
            setCameraOpen((prev) => !prev);
          }}
          onScanCode={(code) => processTicketCode(code, true)}
        />

        {/* Manual Code Entry Fallback */}
        <form onSubmit={handleCheckIn} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Or enter ticket code manually
            </label>
            <div className="flex gap-2">
              <input
                ref={inputRef}
                autoFocus={!cameraOpen}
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
              <div className="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-500 text-emerald-950 flex items-start justify-between gap-3.5">
                <div className="flex items-start gap-3.5">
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
                {scanResult.registration_id && (
                  <button
                    type="button"
                    disabled={undoing}
                    onClick={handleUndo}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100/60 text-emerald-800 text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {undoing ? 'Undoing...' : 'Undo'}
                  </button>
                )}
              </div>
            )}

            {scanResult.result === 'already_checked_in' && (
              <div className="p-5 rounded-2xl bg-amber-50 border-2 border-amber-400 text-amber-950 flex items-start justify-between gap-3.5">
                <div className="flex items-start gap-3.5">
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
                {scanResult.registration_id && (
                  <button
                    type="button"
                    disabled={undoing}
                    onClick={handleUndo}
                    className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 hover:bg-amber-100/60 text-amber-900 text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {undoing ? 'Undoing...' : 'Undo'}
                  </button>
                )}
              </div>
            )}

            {scanResult.result === 'undone' && (
              <div className="p-5 rounded-2xl bg-sky-50 border-2 border-sky-400 text-sky-950 flex items-start gap-3.5">
                <RotateCcw className="w-6 h-6 text-[#0077E6] shrink-0 mt-0.5" />
                <div>
                  <div className="text-base font-extrabold text-[#0077E6]">
                    Check-in undone — {scanResult.attendee_name}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Ticket <span className="font-mono font-bold">{scanResult.ticket_code}</span> has
                    been reverted to Confirmed and can be checked in again.
                  </div>
                </div>
              </div>
            )}

            {scanResult.result === 'waitlisted' && (
              <div className="p-5 rounded-2xl bg-amber-50 border-2 border-amber-400 text-amber-950 flex items-start gap-3.5">
                <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-base font-extrabold text-amber-800">
                    {scanResult.message} — {scanResult.attendee_name}
                  </div>
                  <div className="text-xs text-amber-800 mt-0.5">{scanResult.detail}</div>
                </div>
              </div>
            )}

            {scanResult.result === 'cancelled' && (
              <div className="p-5 rounded-2xl bg-red-50 border-2 border-red-500 text-red-950 flex items-start gap-3.5">
                <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-base font-extrabold text-red-800">
                    {scanResult.message} — {scanResult.attendee_name}
                  </div>
                  <div className="text-xs text-red-700 mt-0.5">{scanResult.detail}</div>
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