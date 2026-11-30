import React, { useState } from 'react';
import { ArrowLeft, Ticket, XCircle, ArrowRight, Lock } from 'lucide-react';
import { lookupTicket } from '../../services/eventService.js';

export default function FindTicketView({ onBack, onTicketFound }) {
  const [ticketCode, setTicketCode] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLookup = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const ticket = await lookupTicket({ ticket_code: ticketCode, email });
      onTicketFound(ticket);
    } catch {
      setError('Ticket not found');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Browse events
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-7">
        <div className="w-11 h-11 rounded-xl bg-sky-100/80 text-[#0077E6] flex items-center justify-center mb-5">
          <Ticket className="w-5 h-5" />
        </div>

        <div className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#0077E6] mb-1">
          YOUR TICKET, RIGHT HERE
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-1">Find my ticket</h1>
        <p className="text-xs text-slate-500 mb-6">
          Enter the ticket code and the email used to register.
        </p>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2"
          >
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLookup} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ticket code</label>
            <input
              type="text"
              value={ticketCode}
              onChange={(e) => setTicketCode(e.target.value.toUpperCase())}
              placeholder="EVT1-SAMPLE1"
              className="w-full px-3.5 py-2.5 text-sm font-mono uppercase rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0077E6]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Registration email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="attendee1@placeholder.test"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0077E6]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#0077E6] hover:bg-[#0284C7] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition"
          >
            {loading ? 'Searching...' : 'Find ticket'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-400">
          <Lock className="w-3.5 h-3.5 text-[#0077E6] shrink-0" />
          <span>Your details stay private unless both fields match.</span>
        </div>
      </div>
    </div>
  );
}