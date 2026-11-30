import React from 'react';
import { ArrowLeft, Check, Calendar, Clock, MapPin, Users, Search, ArrowRight } from 'lucide-react';
import CubeTechCube from '../common/CubeTechCube.jsx';
import TicketQrImage from '../common/TicketQrImage.jsx';
import { formatCebuDate, formatCebuTime } from '../../utils/formatters.js';

export default function TicketView({ ticket, onBack, onFindAnother }) {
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
        <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
          <Check className="w-5 h-5 stroke-[2.5]" />
        </div>
        <div className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#0077E6] mb-1">
          YOU'RE ON THE LIST
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-1">Your event ticket</h1>
        <p className="text-xs text-slate-500">Keep this QR code ready at the door.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 pb-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 text-[10px] font-bold tracking-wider uppercase text-[#0077E6]">
              <CubeTechCube className="w-4 h-4" />
              CUBETECH INNOVATIONS
            </div>
            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
              {ticket.status}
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

        <div className="px-6 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
          <span>One ticket · Free admission</span>
          <span>Show this screen at check-in</span>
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