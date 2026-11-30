import React, { useState } from 'react';
import { Plus, Pencil, Lock, Calendar, Clock, MapPin, Users, X } from 'lucide-react';
import { createStaffEvent, updateStaffEvent } from '../../services/eventService.js';
import { formatCebuDate, formatCebuTime } from '../../utils/formatters.js';

function toCebuParts(isoString) {
  if (!isoString) return { date: '', time: '' };
  const d = new Date(isoString);
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Manila',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
  return { date, time };
}

const EMPTY_FORM = {
  title: '',
  description: '',
  venue: '',
  category: 'WORKSHOP',
  banner_theme: 'sky',
  date: '',
  startTime: '09:00',
  endTime: '12:00',
  capacity: 25,
  status: 'Draft',
};

export default function StaffEventsView({ events, onRefresh }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [closingId, setClosingId] = useState(null);

  const openCreateModal = () => {
    setEditingEvent(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (ev) => {
    const startParts = toCebuParts(ev.starts_at);
    const endParts = toCebuParts(ev.ends_at);
    setEditingEvent(ev);
    setForm({
      title: ev.title,
      description: ev.description,
      venue: ev.venue,
      category: ev.category || 'WORKSHOP',
      banner_theme: ev.banner_theme || 'sky',
      date: startParts.date,
      startTime: startParts.time,
      endTime: endParts.time,
      capacity: ev.capacity,
      status: ev.status,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.title.trim() || !form.description.trim() || !form.venue.trim() || !form.date) {
      setError('Please fill in all required event fields.');
      return;
    }

    if (form.endTime <= form.startTime) {
      setError('End time must be after start time.');
      return;
    }

    const cap = Number(form.capacity);
    if (!Number.isInteger(cap) || cap < 1) {
      setError('Capacity must be at least 1.');
      return;
    }

    if (editingEvent && cap < (editingEvent.registered_count || 0)) {
      setError(
        `Cannot lower capacity to ${cap} because ${editingEvent.registered_count} ${
          editingEvent.registered_count === 1 ? 'person is' : 'people are'
        } already registered.`
      );
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      venue: form.venue.trim(),
      category: form.category,
      banner_theme: form.banner_theme,
      starts_at: `${form.date}T${form.startTime}:00+08:00`,
      ends_at: `${form.date}T${form.endTime}:00+08:00`,
      capacity: cap,
      status: form.status,
    };

    setSaving(true);
    try {
      if (editingEvent) {
        await updateStaffEvent(editingEvent.id, payload);
      } else {
        await createStaffEvent(payload);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setError(err?.error || 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickClose = async (ev) => {
    setClosingId(ev.id);
    try {
      await updateStaffEvent(ev.id, {
        title: ev.title,
        description: ev.description,
        venue: ev.venue,
        category: ev.category,
        banner_theme: ev.banner_theme,
        starts_at: ev.starts_at,
        ends_at: ev.ends_at,
        capacity: ev.capacity,
        status: 'Closed',
      });
      await onRefresh();
    } finally {
      setClosingId(null);
    }
  };

  const statusBadge = (status) => {
    if (status === 'Published') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (status === 'Closed') {
      return 'bg-slate-100 text-slate-600 border-slate-200';
    }
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#0077E6] mb-1">
            EVENT MANAGEMENT
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Manage events</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Only Published events appear to attendees. Closed events stop accepting registrations.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-xl bg-[#0077E6] hover:bg-[#0284C7] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New event
        </button>
      </div>

      <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Event</th>
              <th className="py-3 px-4">Schedule (Cebu)</th>
              <th className="py-3 px-4">Venue</th>
              <th className="py-3 px-4">Capacity</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {events.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">
                  No events created yet. Click &ldquo;New event&rdquo; to get started.
                </td>
              </tr>
            ) : (
              events.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4">
                    <div className="font-mono text-[10px] font-bold text-[#0077E6]">
                      {ev.code_prefix} · {ev.category}
                    </div>
                    <div className="font-bold text-slate-900 text-sm">{ev.title}</div>
                    <div className="text-slate-500 line-clamp-1 max-w-xs">{ev.description}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                    <div className="inline-flex items-center gap-1 font-medium text-slate-800">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {formatCebuDate(ev.starts_at)}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {formatCebuTime(ev.starts_at)} – {formatCebuTime(ev.ends_at)}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {ev.venue}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {ev.registered_count || 0} / {ev.capacity}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center border text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${statusBadge(
                        ev.status
                      )}`}
                    >
                      {ev.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(ev)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold inline-flex items-center gap-1"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>

                      {ev.status !== 'Closed' && (
                        <button
                          type="button"
                          disabled={closingId === ev.id}
                          onClick={() => handleQuickClose(ev)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-slate-600 font-semibold inline-flex items-center gap-1"
                        >
                          <Lock className="w-3 h-3" />
                          {closingId === ev.id ? 'Closing...' : 'Close'}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#0077E6]">
                  {editingEvent ? `EDIT ${editingEvent.code_prefix}` : 'CREATE EVENT'}
                </div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  {editingEvent ? 'Edit event details' : 'New CubeTech event'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Cloud Deployment Hands-On Lab"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-[#0077E6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Brief summary shown on the event card..."
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-[#0077E6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Venue</label>
                <input
                  type="text"
                  required
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  placeholder="e.g., CubeTech Hub, IT Park, Cebu City"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-[#0077E6]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#0077E6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start time
                  </label>
                  <input
                    type="time"
                    required
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#0077E6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    End time
                  </label>
                  <input
                    type="time"
                    required
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#0077E6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Capacity
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#0077E6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-2.5 py-2 text-xs bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-[#0077E6]"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-2.5 py-2 text-xs bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-[#0077E6]"
                  >
                    <option value="WORKSHOP">WORKSHOP</option>
                    <option value="DESIGN LAB">DESIGN LAB</option>
                    <option value="SECURITY">SECURITY</option>
                    <option value="COMMUNITY">COMMUNITY</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Card Tint</label>
                  <select
                    value={form.banner_theme}
                    onChange={(e) => setForm({ ...form, banner_theme: e.target.value })}
                    className="w-full px-2.5 py-2 text-xs bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-[#0077E6]"
                  >
                    <option value="sky">Sky</option>
                    <option value="pink">Pink</option>
                    <option value="indigo">Indigo</option>
                    <option value="emerald">Emerald</option>
                  </select>
                </div>
              </div>

              {editingEvent && (
                <div className="text-[11px] text-slate-500">
                  Currently registered: <strong>{editingEvent.registered_count || 0}</strong>{' '}
                  {editingEvent.registered_count === 1 ? 'attendee' : 'attendees'} (minimum allowed
                  capacity: {Math.max(1, editingEvent.registered_count || 0)}).
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#0077E6] hover:bg-[#0284C7] text-white text-xs font-semibold shadow-sm"
                >
                  {saving ? 'Saving...' : editingEvent ? 'Save changes' : 'Create event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}