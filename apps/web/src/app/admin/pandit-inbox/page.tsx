'use client';

import React, { useEffect, useState } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

export default function PanditInboxPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(true);

  const getToken = () => (typeof window !== 'undefined' ? localStorage.getItem('admin_token') || '' : '');

  const loadInbox = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/spiritual/admin/pandit-inbox`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      setTickets(Array.isArray(data) ? data : []);
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInbox();
  }, []);

  const sendReply = async () => {
    if (!selected || !reply.trim()) return;
    await fetch(`${API_BASE}/spiritual/pandit-chat/${selected.id}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({ message: reply.trim() }),
    });
    setReply('');
    await loadInbox();
  };

  const updateStatus = async (id: string, status: string) => {
    await fetch(`${API_BASE}/spiritual/admin/pandit-inbox/${id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({ status }),
    });
    await loadInbox();
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-amber-900 mb-2">Pandit Chat Inbox</h1>
      <p className="text-sm text-amber-700 mb-6">
        Manage customer consultation requests. Admin replies are clearly labeled as [Admin Support].
      </p>

      {loading ? (
        <p className="text-sm text-gray-500">Loading inbox...</p>
      ) : tickets.length === 0 ? (
        <div className="bg-white rounded-xl p-8 text-center border border-amber-100">
          <p className="text-gray-600">No consultation requests yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            {tickets.map((t) => (
              <div
                key={t.id}
                onClick={() => setSelected(t)}
                className={`p-4 rounded-xl border cursor-pointer bg-white ${
                  selected?.id === t.id ? 'border-amber-600 ring-1 ring-amber-600' : 'border-amber-100'
                }`}
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="font-semibold text-sm text-gray-900">{t.user?.name || 'Customer'}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-900">{t.status}</span>
                </div>
                <p className="text-xs text-gray-600">{t.subject}</p>
              </div>
            ))}
          </div>

          {selected && (
            <div className="bg-white rounded-xl border border-amber-100 p-4 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center pb-3 border-b mb-3">
                  <h2 className="font-bold text-gray-900">{selected.user?.name || 'Customer'}</h2>
                  <select
                    value={selected.status}
                    onChange={(e) => updateStatus(selected.id, e.target.value)}
                    className="text-xs border rounded px-2 py-1"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </div>
                <div className="space-y-2 max-h-72 overflow-y-auto mb-4">
                  {(selected.messages || []).map((m: any) => (
                    <div
                      key={m.id}
                      className={`p-2.5 rounded-lg text-xs ${
                        m.isAdmin ? 'bg-amber-50 text-amber-950 ml-6' : 'bg-gray-100 text-gray-900 mr-6'
                      }`}
                    >
                      {m.message}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Reply as Admin Support..."
                  className="flex-1 border rounded-lg px-3 py-2 text-sm"
                />
                <button
                  onClick={sendReply}
                  className="bg-amber-800 text-white px-4 py-2 rounded-lg text-sm font-semibold"
                >
                  Send
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
