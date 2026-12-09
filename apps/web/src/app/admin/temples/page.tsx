'use client';

import React, { useEffect, useState } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

export default function AdminTemplesPage() {
  const [temples, setTemples] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [deity, setDeity] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [darshanTimings, setDarshanTimings] = useState('06:00 AM - 09:00 PM');
  const [description, setDescription] = useState('');

  const getToken = () => (typeof window !== 'undefined' ? localStorage.getItem('admin_token') || '' : '');

  const loadTemples = async () => {
    const res = await fetch(`${API_BASE}/spiritual/admin/temples`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const data = await res.json();
    setTemples(Array.isArray(data?.items) ? data.items : []);
  };

  useEffect(() => {
    loadTemples();
  }, []);

  const addTemple = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !city.trim()) return;
    await fetch(`${API_BASE}/spiritual/admin/temples`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({ name, deity, city, state, darshanTimings, description, published: true }),
    });
    setName('');
    setDeity('');
    setCity('');
    setDescription('');
    await loadTemples();
  };

  const deleteTemple = async (id: string) => {
    await fetch(`${API_BASE}/spiritual/admin/temples/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    await loadTemples();
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-amber-900 mb-4">Temple Directory Management</h1>
      <form onSubmit={addTemple} className="bg-white p-4 rounded-xl border border-amber-100 mb-6 grid grid-cols-1 md:grid-cols-2 gap-3">
        <input className="border rounded px-3 py-2 text-sm" placeholder="Temple Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input className="border rounded px-3 py-2 text-sm" placeholder="Deity" value={deity} onChange={(e) => setDeity(e.target.value)} />
        <input className="border rounded px-3 py-2 text-sm" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} required />
        <input className="border rounded px-3 py-2 text-sm" placeholder="Darshan Timings" value={darshanTimings} onChange={(e) => setDarshanTimings(e.target.value)} />
        <input className="border rounded px-3 py-2 text-sm md:col-span-2" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <button type="submit" className="bg-amber-800 text-white px-4 py-2 rounded-lg text-sm font-semibold md:col-span-2">
          Add & Publish Temple
        </button>
      </form>

      <div className="space-y-3">
        {temples.map((t) => (
          <div key={t.id} className="bg-white p-4 rounded-xl border border-amber-100 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-gray-900">{t.name}</h3>
              <p className="text-xs text-gray-600">{t.deity} • {t.city}, {t.state} • {t.darshanTimings}</p>
            </div>
            <button onClick={() => deleteTemple(t.id)} className="text-xs text-red-600 font-semibold">
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
