import React from 'react';
import { X, Calendar, Clock, MapPin, Users, ArrowRight } from 'lucide-react';
import { formatCebuDate, formatCebuTime } from '../../utils/formatters.js';

export default function EventDetailsModal({ event, onClose, onProceedToRegister }) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6"
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <span
              className={`inline-block text-[10px] font-bold tracking-widest uppercase mb-1 ${
                event.is_full ? 'text-amber-600' : 'text-[#0077E6]'
              }`}
            >
              {event.is_full ? 'FULL EVENT · WAITLIST OPEN' : event.category}
            </span>
            <h3 className="text-xl font-bold text-slate-900">{event.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed mb-5">{event.description}</p>

        <div className="bg-sky-50/70 border border-sky-100 rounded-xl p-4 space-y-2.5 text-xs text-slate-700 mb-6">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-4 h-4 text-[#0077E6]" />
            <span className="font-medium">{formatCebuDate(event.starts_at)}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-[#0077E6]" />
            <span className="font-medium">
              {formatCebuTime(event.starts_at)} – {formatCebuTime(event.ends_at)} (Cebu time, UTC+8)
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-[#0077E6]" />
            <span className="font-medium">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-[#0077E6]" />
            <span className="font-medium">
              {event.is_full
                ? `Full (${event.registered_count} of ${event.capacity} registered${
                    event.waitlist_count > 0 ? ` · ${event.waitlist_count} on waitlist` : ''
                  })`
                : `${event.spots_left} of ${event.capacity} spots left`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onProceedToRegister(event)}
            className={`flex-1 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm text-white ${
              event.is_full
                ? 'bg-amber-500 hover:bg-amber-600'
                : 'bg-[#0077E6] hover:bg-[#0284C7]'
            }`}
          >
            {event.is_full ? (
              <>
                Join Waitlist <ArrowRight className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                Register <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}