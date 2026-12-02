import React, { useEffect, useState } from 'react';
import { ShieldCheck, ExternalLink, RefreshCw } from 'lucide-react';
import { getAuditLogs } from '../../services/eventService.js';
import { formatCebuDateTime } from '../../utils/formatters.js';

const ACTION_STYLES = {
  EVENT_CREATED: 'bg-sky-50 text-[#0077E6] border-sky-200',
  EVENT_UPDATED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  CHECK_IN: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  UNDO_CHECK_IN: 'bg-amber-50 text-amber-800 border-amber-200',
  WAITLIST_PROMOTED: 'bg-teal-50 text-teal-700 border-teal-200',
  REGISTRATION_CANCELLED: 'bg-red-50 text-red-700 border-red-200',
};

export default function StaffAuditLogView() {
  const [logs, setLogs] = useState([]);
  const [emailPreviewUrl, setEmailPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await getAuditLogs();
      setLogs(res.logs || []);
      setEmailPreviewUrl(res.latest_email_preview_url || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <div className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#0077E6]">
              ORGANIZER SECURITY &amp; ACTIVITY
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">Audit Log</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Tracks event changes, check-ins, undo check-ins, cancellations, and waitlist
              promotions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {emailPreviewUrl && (
              <a
                href={emailPreviewUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-sky-50 border border-sky-200 text-[#0077E6] hover:bg-sky-100 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Sandbox Email
              </a>
            )}
            <button
              type="button"
              onClick={loadLogs}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading audit trail...</div>
        ) : logs.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            No staff actions recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">When (Cebu)</th>
                  <th className="py-3 px-4">Staff</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {formatCebuDateTime(entry.created_at)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      @{entry.staff_username}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          ACTION_STYLES[entry.action] ||
                          'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        {entry.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-700">
                      {entry.target_id}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{entry.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}