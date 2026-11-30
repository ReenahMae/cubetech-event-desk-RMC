import React from 'react';
import { Search, Calendar, Clock, MapPin, ArrowRight } from 'lucide-react';
import CubeTechCube from '../common/CubeTechCube.jsx';
import { formatCebuDate, formatCebuTime, isCebuToday } from '../../utils/formatters.js';

const BANNER_STYLES = {
  sky: 'from-[#DDF1FE] via-[#E8F6FF] to-[#D4EEFD]',
  pink: 'from-[#ECE6FE] via-[#F5E8FC] to-[#FCE8F4]',
  indigo: 'from-[#E3E9FA] via-[#E9EDFC] to-[#EDE9FB]',
  emerald: 'from-[#DCFCE7] via-[#ECFDF5] to-[#D1FAE5]',
};

const BADGE_TEXT_STYLES = {
  sky: 'text-[#0284C7]',
  pink: 'text-[#7C3AED]',
  indigo: 'text-[#4F46E5]',
  emerald: 'text-[#059669]',
};

export default function EventsView({
  events,
  loading,
  search,
  onSearch,
  onOpenDetails,
  onOpenRegister,
}) {
  return (
    <div>
      {/* HERO BANNER */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#DCF0FD] via-[#EBF6FE] to-[#D6EDFC] border border-sky-200/60 px-7 py-8 md:px-11 md:py-10 mb-9">
        <div className="relative z-10 max-w-xl">
          <div className="inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.14em] uppercase text-[#0284C7] mb-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0284C7]" />
            CEBU COMMUNITY · CUBETECH INNOVATIONS
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 mb-2 leading-tight">
            Good ideas happen <span className="text-[#0077E6]">together.</span>
          </h1>
          <p className="text-xs md:text-sm text-slate-600">
            Find your next conversation, workshop, or new perspective.
          </p>
        </div>

        {/* Right Decorative Emblem */}
        <div className="hidden md:flex items-center justify-center absolute right-14 top-1/2 -translate-y-1/2">
          <div className="w-36 h-36 rounded-full border border-dashed border-sky-300/70 flex items-center justify-center">
            <div className="w-20 h-20 rounded-full bg-white shadow-sm flex items-center justify-center">
              <CubeTechCube className="w-10 h-10" />
            </div>
          </div>
          <div className="-ml-4 mt-14 bg-white/95 border border-slate-200/80 rounded-lg px-2.5 py-1 text-[9px] font-bold tracking-wider text-slate-500 shadow-sm text-center leading-tight">
            CEBU
            <br />
            UTC+8
          </div>
        </div>
      </section>

      {/* SECTION HEADER & SEARCH */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <div className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#0077E6] mb-1">
            YOUR NEXT GOOD THING
          </div>
          <h2 className="text-xl font-bold text-slate-900">Community events</h2>
          <p className="text-xs text-slate-500">Free to join. Made for curious people.</p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search events or venues"
            className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-white border border-slate-200 rounded-xl shadow-2xs focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0077E6]"
          />
        </div>
      </div>

      {/* 4 TALL SLIM CARDS GRID */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-[420px] bg-white rounded-2xl border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {events.map((ev, idx) => {
            const today = isCebuToday(ev.starts_at);
            const gradient = BANNER_STYLES[ev.banner_theme] || BANNER_STYLES.sky;
            const badgeColor = ev.is_full
              ? 'text-amber-700'
              : BADGE_TEXT_STYLES[ev.banner_theme] || 'text-[#0284C7]';

            return (
              <article
                key={ev.id}
                onClick={() => onOpenDetails(ev)}
                className="group cursor-pointer bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-sky-300 transition flex flex-col justify-between overflow-hidden"
              >
                <div>
                  {/* Tall Pastel Header with Grid Pattern & White Circle Emblem */}
                  <div
                    className={`relative h-40 bg-gradient-to-br ${gradient} flex items-center justify-center border-b border-slate-100 overflow-hidden`}
                  >
                    <div className="absolute inset-0 card-grid-overlay pointer-events-none" />

                    <span
                      className={`absolute z-10 top-3.5 left-3.5 bg-white/95 ${badgeColor} text-[9px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-md shadow-2xs`}
                    >
                      {ev.is_full ? 'FULL · WAITLIST' : ev.category}
                    </span>

                    <div className="relative z-10 w-20 h-20 rounded-full bg-white shadow-sm flex items-center justify-center">
                      <CubeTechCube className="w-9 h-9" />
                      <span className="absolute -bottom-1 -right-2 bg-white border border-slate-200 text-[9px] font-bold text-slate-600 px-1.5 py-0.5 rounded-md shadow-2xs">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <span className="absolute z-10 bottom-3 right-3.5 text-[9px] font-semibold tracking-widest text-slate-400">
                      2026 · CEBU
                    </span>
                  </div>

                  {/* Tall Card Body */}
                  <div className="p-5 pb-4">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mb-2">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#0077E6] shrink-0" />
                        {formatCebuDate(ev.starts_at)}
                      </span>
                      {today && (
                        <span className="bg-emerald-50 text-emerald-600 border border-emerald-200/80 text-[9px] font-bold px-2 py-0.5 rounded-md">
                          TODAY
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0077E6] transition mb-2 leading-snug">
                      {ev.title}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed line-clamp-3 mb-5">
                      {ev.description}
                    </p>

                    <div className="space-y-2 text-[11px] text-slate-500">
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-[#0077E6] shrink-0" />
                        <span>
                          {formatCebuTime(ev.starts_at)} – {formatCebuTime(ev.ends_at)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#0077E6] shrink-0" />
                        <span className="truncate">{ev.venue}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    <div
                      className={`text-xs font-bold ${
                        ev.is_full ? 'text-amber-700' : 'text-slate-800'
                      }`}
                    >
                      {ev.is_full ? 'Full · Waitlist open' : `${ev.spots_left} spots left`}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {ev.registered_count} of {ev.capacity} registered
                      {ev.is_full && ev.waitlist_count > 0 ? ` · ${ev.waitlist_count} waiting` : ''}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenRegister(ev);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition shadow-2xs ${
                      ev.is_full
                        ? 'bg-amber-500 hover:bg-amber-600 text-white'
                        : 'bg-[#0077E6] hover:bg-[#0284C7] text-white'
                    }`}
                  >
                    {ev.is_full ? (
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
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}