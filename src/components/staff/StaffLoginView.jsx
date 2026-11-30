import React, { useState } from 'react';
import { ArrowLeft, Lock, ArrowRight } from 'lucide-react';
import { staffLogin } from '../../services/eventService.js';

export default function StaffLoginView({ onBack, onLoggedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await staffLogin({ username, password });
      onLoggedIn(data.user);
    } catch (err) {
      setError(err?.error || 'Invalid credentials');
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
        <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-5">
          <Lock className="w-5 h-5" />
        </div>

        <div className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#0077E6] mb-1">
          CUBETECH STAFF
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-1">Welcome back.</h1>
        <p className="text-xs text-slate-500 mb-6">Sign in to open the door desk.</p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0077E6]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0077E6]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#0077E6] hover:bg-[#0284C7] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition"
          >
            {loading ? 'Signing in...' : 'Sign in'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px]">
          <span className="font-bold tracking-wider uppercase text-[#0077E6]">DEMO ACCESS</span>
          <span className="font-mono text-slate-600">
            <strong>doorstaff</strong> · cube2026
          </span>
        </div>
      </div>
    </div>
  );
}