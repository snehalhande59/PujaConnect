'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveClientSession } from '@/lib/auth';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

export default function PanditLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('pandit@devsutra.in');
  const [password, setPassword] = useState('Pandit@123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/pandit/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const raw = await res.json();
      const data = raw?.data || raw;
      if (!res.ok || !data?.token) {
        throw new Error(raw?.message || data?.message || 'Invalid Pandit credentials');
      }
      localStorage.setItem('pandit_token', data.token);
      localStorage.setItem('pandit_user', JSON.stringify(data.user || {}));
      if (data.user) {
        saveClientSession(data.token, data.user);
      }
      router.push('/pandit/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDF8F2] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-amber-200 p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-amber-900 text-amber-100 font-bold text-xl mb-3">
            ॐ
          </div>
          <h1 className="text-2xl font-bold text-amber-950">DevSutra Pandit Portal</h1>
          <p className="text-sm text-amber-700 mt-1">Sign in to manage your assigned Pujas &amp; schedule</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-amber-900 mb-1">Pandit Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border border-amber-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-700"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-amber-900 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full border border-amber-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-700"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-900 hover:bg-amber-800 text-white font-semibold py-2.5 rounded-xl text-sm transition"
          >
            {loading ? 'Signing in...' : 'Sign In to Pandit Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
