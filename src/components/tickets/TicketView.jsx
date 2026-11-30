import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Calendar,
  Clock,
  MapPin,
  Users,
  Search,
  ArrowRight,
  Lock,
  XCircle,
} from 'lucide-react';
import CubeTechCube from '../common/CubeTechCube.jsx';
import TicketQrImage from '../common/TicketQrImage.jsx';
import { cancelTicketByAttendee } from '../../services/eventService.js';
import { formatCebuDate, formatCebuTime } from '../../utils/formatters.js';

export default function TicketView({ ticket, onBack, onFindAnother, onTicketUpdated }) {
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const isWaitlisted = ticket.status === 'Waitlisted';
  const isCancelled = ticket.status === 'Cancelled';
  const canCancel = ticket.status === 'Confirmed' || ticket.status === 'Waitlisted';

  const handleConfirmCancel = async () => {
    setCancelError('');
    setCancelling(true);
    try {
      const updated = await cancelTicketByAttendee({
        ticket_code: ticket.ticket_code,
        email: ticket.email,
      });
      setConfirmingCancel(false);
      if (onTicketUpdated) {
        onTicketUpdated(updated);
      }
    } catch (err) {
      setCancelError(err?.error || 'Could not cancel registration.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to events
      </button>

      <div className="text-center mb-6">
        {isCancelled ? (
          <>
            <div className="w-11 h-11 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <XCircle className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="text-[10px] font-bold tracking-[0.16em] uppercase text-red-600 mb-1">
              CANCELLED
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 mb-1">
              Registration cancelled
            </h1>
            <p className="text-xs text-slate-500">
              Your spot has been released and this ticket is no longer valid for entry.
            </p>
          </>
        ) : isWaitlisted ? (
          <>
            <div className="w-11 h-11 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-3">
              <Clock className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="text-[10px] font-bold tracking-[0.16em] uppercase text-amber-600 mb-1">
              WAITLISTED
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 mb-1">
              You are #{ticket.waitlist_position || 1} on the waitlist
            </h1>
            <p className="text-xs text-slate-500">
              No QR ticket is issued while on the waitlist. If a spot opens, staff can confirm your
              seat.
            </p>
          </>
        ) : (
          <>
            <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <Check className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#0077E6] mb-1">
              YOU'RE ON THE LIST
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 mb-1">Your event ticket</h1>
            <p className="text-xs text-slate-500">Keep this QR code ready at the door.</p>
          </>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 pb-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 text-[10px] font-bold tracking-wider uppercase text-[#0077E6]">
              <CubeTechCube className="w-4 h-4" />
              CUBETECH INNOVATIONS
            </div>
            <span
              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                isCancelled
                  ? 'bg-red-50 text-red-700 border-red-200/80'
                  : isWaitlisted
                    ? 'bg-amber-50 text-amber-800 border-amber-200/80'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
              }`}
            >
              {isWaitlisted ? `Waitlisted · #${ticket.waitlist_position || 1}` : ticket.status}
            </span>
          </div>

          <div className="text-[10px] font-bold tracking-widest uppercase text-[#0077E6] mb-1">
            {ticket.event.category || 'COMMUNITY MEETUP'}
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mb-1">{ticket.event.title}</h2>
          <p className="text-xs text-slate-500 mb-5">{ticket.event.description}</p>

          <div className="border-t border-slate-100 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-[#0077E6] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  DATE
                </div>
                <div className="font-semibold text-slate-800">
                  {formatCebuDate(ticket.event.starts_at)}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#0077E6] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  TIME · CEBU
                </div>
                <div className="font-semibold text-slate-800">
                  {formatCebuTime(ticket.event.starts_at)} – {formatCebuTime(ticket.event.ends_at)}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#0077E6] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  VENUE
                </div>
                <div className="font-semibold text-slate-800">{ticket.event.venue}</div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Users className="w-4 h-4 text-[#0077E6] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  ATTENDEE
                </div>
                <div className="font-semibold text-slate-800">{ticket.full_name}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-dashed border-slate-200" />

        {isCancelled ? (
          <div className="p-6 flex flex-col sm:flex-row items-center gap-6 bg-red-50/30">
            <div className="w-28 h-28 bg-red-50 border-2 border-dashed border-red-200 rounded-2xl flex flex-col items-center justify-center text-center p-3 shrink-0">
              <XCircle className="w-6 h-6 text-red-500 mb-1" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-700">
                Cancelled
              </span>
            </div>
            <div className="text-center sm:text-left">
              <div className="text-[10px] font-bold tracking-widest uppercase text-red-600 mb-1">
                CANCELLED TICKET CODE
              </div>
              <div className="text-2xl font-extrabold tracking-wide text-slate-400 line-through font-mono mb-1.5">
                {ticket.ticket_code}
              </div>
              <p className="text-xs text-slate-500">
                This registration was cancelled. You may register again from the Events page if
                seats are still open.
              </p>
            </div>
          </div>
        ) : isWaitlisted ? (
          <div className="p-6 flex flex-col sm:flex-row items-center gap-6 bg-amber-50/40">
            <div className="w-28 h-28 bg-amber-50 border-2 border-dashed border-amber-300 rounded-2xl flex flex-col items-center justify-center text-center p-3 shrink-0">
              <Lock className="w-6 h-6 text-amber-600 mb-1" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                No QR Yet
              </span>
            </div>
            <div className="text-center sm:text-left">
              <div className="text-[10px] font-bold tracking-widest uppercase text-amber-700 mb-1">
                WAITLIST REFERENCE CODE
              </div>
              <div className="text-2xl font-extrabold tracking-wide text-slate-800 font-mono mb-1.5">
                {ticket.ticket_code}
              </div>
              <p className="text-xs text-slate-600">
                You are <strong>#{ticket.waitlist_position || 1} on the waitlist</strong>. Save this
                reference code and check <strong>Find my ticket</strong> to see if your seat is
                confirmed.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-6 flex flex-col sm:flex-row items-center gap-6">
            <div className="p-3 bg-white border border-slate-200 rounded-2xl shadow-2xs shrink-0">
              <TicketQrImage value={ticket.ticket_code} />
            </div>
            <div className="text-center sm:text-left">
              <div className="text-[10px] font-bold tracking-widest uppercase text-slate-400 mb-1">
                YOUR TICKET CODE
              </div>
              <div className="text-2xl font-extrabold tracking-wide text-[#0077E6] font-mono mb-1.5">
                {ticket.ticket_code}
              </div>
              <p className="text-xs text-slate-500">
                Scan the QR code or share the code with event staff.
              </p>
            </div>
          </div>
        )}

        {canCancel && (
          <div className="px-6 py-4 bg-slate-50/60 border-t border-slate-100">
            {cancelError && (
              <div className="mb-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {cancelError}
              </div>
            )}

            {!confirmingCancel ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500">
                  Can no longer attend? Cancel to free up your spot.
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmingCancel(true)}
                  className="px-3 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-red-600 shrink-0 transition"
                >
                  Cancel registration
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-red-50/80 border border-red-200">
                <span className="text-xs font-semibold text-red-800">
                  Cancel registration for {ticket.email}? This cannot be undone.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={() => setConfirmingCancel(false)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Keep ticket
                  </button>
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={handleConfirmCancel}
                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                  >
                    {cancelling ? 'Cancelling...' : 'Yes, cancel'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="px-6 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
          <span>
            {isCancelled
              ? 'Cancelled registration · Void'
              : isWaitlisted
                ? 'Waitlist entry · Not valid for door entry'
                : 'One ticket · Free admission'}
          </span>
          <span>
            {isCancelled
              ? 'Spot released'
              : isWaitlisted
                ? 'Use Find my ticket to check status'
                : 'Show this screen at check-in'}
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onFindAnother}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Search className="w-3.5 h-3.5 text-slate-400" />
          Find another ticket
        </button>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-100/80 hover:bg-sky-200/80 text-xs font-semibold text-[#0077E6]"
        >
          Browse more events
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}