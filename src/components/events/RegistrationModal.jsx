import React, { useState } from 'react';
import { X, ArrowRight, Ticket, Clock } from 'lucide-react';
import CubeTechCube from '../common/CubeTechCube.jsx';
import { registerAttendee } from '../../services/eventService.js';
import { formatCebuDate, formatCebuTime } from '../../utils/formatters.js';

export default function RegistrationModal({ event, onClose, onSuccess }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateClient = () => {
    const errs = {};
    if (!fullName.trim()) errs.full_name = 'Full name is required.';
    if (!email.trim()) {
      errs.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!mobile.trim()) {
      errs.mobile = 'Mobile number is required.';
    } else if (!/^09\d{9}$/.test(mobile.trim())) {
      errs.mobile = 'Must be an 11-digit Philippine mobile number starting with 09.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');
    if (!validateClient()) return;

    setSubmitting(true);
    try {
      const ticket = await registerAttendee(event.id, {
        full_name: fullName.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
      });
      onSuccess(ticket);
    } catch (err) {
      if (err?.fieldErrors) setFieldErrors(err.fieldErrors);
      setGeneralError(err?.error || 'Could not complete registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6"
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <div
              className={`text-[10px] font-bold tracking-[0.15em] uppercase mb-1 ${
                event.is_full ? 'text-amber-600' : 'text-[#0077E6]'
              }`}
            >
              {event.is_full ? 'EVENT FULL · WAITLIST' : 'FREE REGISTRATION'}
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              {event.is_full ? 'Join the waitlist' : 'Save your spot'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-sky-50/90 border border-sky-100 rounded-xl p-3.5 flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-lg bg-white border border-sky-100 flex items-center justify-center shrink-0">
            <CubeTechCube className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">{event.title}</div>
            <div className="text-[11px] text-slate-500 truncate">
              {formatCebuDate(event.starts_at)} · {formatCebuTime(event.starts_at)} · {event.venue}
            </div>
          </div>
        </div>

        {event.is_full && (
          <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              All {event.capacity} confirmed seats are taken. Join the waitlist now—you will not get
              a QR ticket until staff promotes your spot.
            </span>
          </div>
        )}

        {generalError && !Object.keys(fieldErrors).length && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {generalError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 ${
                fieldErrors.full_name
                  ? 'border-red-400 focus:ring-red-500/20'
                  : 'border-slate-200 focus:border-[#0077E6] focus:ring-sky-500/20'
              }`}
            />
            {fieldErrors.full_name && (
              <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.full_name}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 ${
                fieldErrors.email
                  ? 'border-red-400 focus:ring-red-500/20'
                  : 'border-slate-200 focus:border-[#0077E6] focus:ring-sky-500/20'
              }`}
            />
            {fieldErrors.email && (
              <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mobile number
            </label>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="09171234567"
              maxLength={11}
              className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 ${
                fieldErrors.mobile
                  ? 'border-red-400 focus:ring-red-500/20'
                  : 'border-slate-200 focus:border-[#0077E6] focus:ring-sky-500/20'
              }`}
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Philippine number · 11 digits starting with 09
            </p>
            {fieldErrors.mobile && (
              <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.mobile}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`w-full py-3 rounded-xl disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition ${
              event.is_full
                ? 'bg-amber-500 hover:bg-amber-600'
                : 'bg-[#0077E6] hover:bg-[#0284C7]'
            }`}
          >
            {submitting
              ? event.is_full
                ? 'Joining waitlist...'
                : 'Confirming...'
              : event.is_full
                ? 'Join waitlist'
                : 'Confirm registration'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <Ticket className="w-3.5 h-3.5 text-[#0077E6]" />
          <span>
            {event.is_full
              ? 'You will see your exact waitlist position right away'
              : 'Your e-ticket will appear here after registration'}
          </span>
        </div>
      </div>
    </div>
  );
}