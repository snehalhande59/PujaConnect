'use client';

import React, { useEffect, useState, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import PanditLayout, { getPanditAuthToken } from '@/components/pandit/PanditLayout';
import {
  ShieldCheck,
  UserCheck,
  Clock,
  Calendar,
  Star,
  RefreshCw,
  MapPin,
  MessageSquare,
  Bell,
  CheckCircle2,
  Loader2,
  X,
  ArrowUpRight,
} from 'lucide-react';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

function PanditDashboardContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams?.get('tab') || 'dashboard';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [overview, setOverview] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [chatState, setChatState] = useState<any>(null);
  const [chatInput, setChatInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [postForm, setPostForm] = useState({ title: '', category: 'Puja Information', content: '' });
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    city: '',
    state: '',
    experienceYears: '1',
    languages: '',
    specializations: '',
    serviceAreas: '',
    bio: '',
  });
  const [profileMsg, setProfileMsg] = useState('');

  useEffect(() => {
    const t = searchParams?.get('tab');
    if (t) setActiveTab(t);
  }, [searchParams]);

  const loadAll = useCallback(async () => {
    const token = getPanditAuthToken();
    if (!token) return;
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      const [ovRes, bkRes, rvRes, ntRes, psRes] = await Promise.all([
        fetch(`${API_BASE}/pandit-dashboard/overview?_t=${Date.now()}`, { headers }),
        fetch(`${API_BASE}/pandit-dashboard/bookings?_t=${Date.now()}`, { headers }),
        fetch(`${API_BASE}/pandit-dashboard/reviews?_t=${Date.now()}`, { headers }),
        fetch(`${API_BASE}/pandit-dashboard/notifications?_t=${Date.now()}`, { headers }),
        fetch(`${API_BASE}/pandit-dashboard/posts?_t=${Date.now()}`, { headers }),
      ]);

      const [ovRaw, bkRaw, rvRaw, ntRaw, psRaw] = await Promise.all([
        ovRes.ok ? ovRes.json() : null,
        bkRes.ok ? bkRes.json() : null,
        rvRes.ok ? rvRes.json() : null,
        ntRes.ok ? ntRes.json() : null,
        psRes.ok ? psRes.json() : null,
      ]);

      const ov = ovRaw?.data ?? ovRaw;
      const bk = bkRaw?.data ?? bkRaw;
      const rv = rvRaw?.data ?? rvRaw;
      const nt = ntRaw?.data ?? ntRaw;
      const ps = psRaw?.data ?? psRaw;

      setOverview(ov);
      setBookings(Array.isArray(bk?.items) ? bk.items : []);
      setReviews(Array.isArray(rv?.items) ? rv.items : []);
      setNotifications(Array.isArray(nt?.items) ? nt.items : []);
      setPosts(Array.isArray(ps?.items) ? ps.items : []);

      if (ov?.pandit) {
        setProfileForm({
          fullName: ov.pandit.fullName || '',
          city: ov.pandit.city || '',
          state: ov.pandit.state || 'Maharashtra',
          experienceYears: String(ov.pandit.experienceYears || 1),
          languages: Array.isArray(ov.pandit.languages) ? ov.pandit.languages.join(', ') : '',
          specializations: Array.isArray(ov.pandit.specializations) ? ov.pandit.specializations.join(', ') : '',
          serviceAreas: Array.isArray(ov.pandit.serviceAreas) ? ov.pandit.serviceAreas.join(', ') : '',
          bio: ov.pandit.bio || '',
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const updateBookingStatus = async (bookingId: string, status: string) => {
    const token = getPanditAuthToken();
    await fetch(`${API_BASE}/pandit-dashboard/bookings/${bookingId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    await loadAll();
    if (selectedBooking?.id === bookingId) {
      setSelectedBooking((prev: any) => (prev ? { ...prev, status } : null));
    }
  };

  const openChat = async (bookingId: string) => {
    const token = getPanditAuthToken();
    const res = await fetch(`${API_BASE}/pandit-dashboard/bookings/${bookingId}/chat`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const raw = await res.json();
      setChatState(raw?.data ?? raw);
    }
  };

  const sendChat = async () => {
    if (!selectedBooking?.id || !chatInput.trim()) return;
    const token = getPanditAuthToken();
    const res = await fetch(`${API_BASE}/pandit-dashboard/bookings/${selectedBooking.id}/chat/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ message: chatInput.trim() }),
    });
    if (res.ok) setChatInput('');
    await openChat(selectedBooking.id);
  };

  useEffect(() => {
    if (!chatState || chatState.expired || !selectedBooking?.id) return;
    const t = setInterval(() => openChat(selectedBooking.id), 3000);
    return () => clearInterval(t);
  }, [chatState, selectedBooking?.id]);

  const handleSaveMyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overview?.pandit?.id) return;
    setProfileMsg('');
    const token = getPanditAuthToken();
    const res = await fetch(`${API_BASE}/pandit-dashboard/pandits/${overview.pandit.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        ...profileForm,
        experienceYears: Number(profileForm.experienceYears || 1),
      }),
    });
    setProfileMsg(res.ok ? 'Profile saved successfully.' : 'Failed to save profile.');
    if (res.ok) await loadAll();
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postForm.title.trim() || !postForm.content.trim()) return;
    const token = getPanditAuthToken();
    await fetch(`${API_BASE}/pandit-dashboard/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...postForm, status: 'PENDING_APPROVAL' }),
    });
    setPostForm({ title: '', category: 'Puja Information', content: '' });
    await loadAll();
  };

  const handleMarkAllRead = async () => {
    const token = getPanditAuthToken();
    await fetch(`${API_BASE}/pandit-dashboard/notifications/read-all`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadAll();
  };

  const counts = overview?.counts || {};

  return (
    <PanditLayout activeModule={activeTab} onSelectModule={setActiveTab}>
      <div className="space-y-6">
        {/* Top Banner Header (Same SaaS design as Admin) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
              DevSutra Pandit Command Center
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Namaste Pt. {overview?.pandit?.fullName || 'Scholar'} • Assigned ceremonies, Pandit Management &amp; Devotee Support
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadAll}
              className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border border-stone-200"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-600' : ''}`} />
              <span>Refresh</span>
            </button>
            <Link
              href="/pandit/pandits"
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow-xs transition flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Open Pandit Management</span>
            </Link>
          </div>
        </div>

        {loading && !overview ? (
          <div className="py-20 text-center bg-white rounded-2xl border border-stone-200">
            <Loader2 className="w-8 h-8 text-amber-600 animate-spin mx-auto mb-2" />
            <p className="text-xs text-stone-500">Loading real-time data from PostgreSQL...</p>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <>
                {/* Overview KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
                  {[
                    { label: 'Total Pandits', val: counts.totalPandits ?? 0, icon: ShieldCheck, color: 'text-amber-700 bg-amber-50' },
                    { label: 'Active Pandits', val: counts.activePandits ?? 0, icon: UserCheck, color: 'text-emerald-700 bg-emerald-50' },
                    { label: 'Pending Verification', val: counts.pendingVerification ?? 0, icon: Clock, color: 'text-amber-800 bg-amber-100' },
                    { label: 'Inactive Pandits', val: counts.inactivePandits ?? 0, icon: X, color: 'text-rose-700 bg-rose-50' },
                    { label: 'Assigned Bookings', val: counts.totalAssigned ?? 0, icon: Calendar, color: 'text-teal-700 bg-teal-50' },
                    { label: 'Pending Requests', val: counts.pendingAcceptance ?? 0, icon: Bell, color: 'text-indigo-700 bg-indigo-50' },
                  ].map((c) => {
                    const Icon = c.icon;
                    return (
                      <div key={c.label} className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-stone-500">{c.label}</span>
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${c.color}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                        </div>
                        <p className="text-2xl font-extrabold text-stone-900 mt-2">{c.val}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Management Shortcut Banner */}
                {overview?.pandit?.canManagePandits && (
                  <div className="bg-[#0F2F2F] text-white rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-base">Pandit Management &amp; Onboarding Console</h3>
                      <p className="text-xs text-teal-200 mt-0.5">
                        View all {counts.totalPandits ?? 0} database Pandits, add new scholars, edit profiles &amp; send personal notifications.
                      </p>
                    </div>
                    <Link
                      href="/pandit/pandits"
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold rounded-xl text-xs flex items-center gap-1.5 shrink-0"
                    >
                      <span>Manage Pandits</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                )}
              </>
            )}

            {(activeTab === 'dashboard' || activeTab === 'bookings' || activeTab === 'calendar' || activeTab === 'communication') && (
              <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-xs">
                <div className="p-5 border-b border-stone-100 flex items-center justify-between">
                  <div>
                    <h2 className="font-bold text-base text-stone-900">
                      {activeTab === 'calendar' ? 'Booking Calendar Schedule' : 'Assigned Bookings & Customer Communication'}
                    </h2>
                    <p className="text-xs text-stone-500">Operational ceremony schedule (Zero financial figures shown per policy)</p>
                  </div>
                </div>
                {bookings.length === 0 ? (
                  <div className="p-12 text-center text-xs text-stone-400">
                    <Calendar className="w-8 h-8 mx-auto mb-2 text-stone-300" />
                    No bookings assigned yet. Admin-assigned Puja bookings will appear here live.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-stone-700">
                      <thead className="bg-stone-50 text-stone-500 uppercase text-[10px] font-bold border-b border-stone-200">
                        <tr>
                          <th className="p-4">Booking #</th>
                          <th className="p-4">Ceremony</th>
                          <th className="p-4">Devotee</th>
                          <th className="p-4">Date &amp; Slot</th>
                          <th className="p-4">City</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {bookings.map((b) => (
                          <tr key={b.id} className="hover:bg-stone-50/80">
                            <td className="p-4 font-mono font-bold">{b.bookingNumber || b.id.slice(0, 8)}</td>
                            <td className="p-4 font-bold text-stone-900">{b.puja?.title || 'Vedic Puja'}</td>
                            <td className="p-4">{b.customer?.fullName}</td>
                            <td className="p-4">
                              {String(b.bookingDate || '').slice(0, 10)} • {b.timeSlot}
                            </td>
                            <td className="p-4">{b.address?.city || '-'}</td>
                            <td className="p-4">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                {b.status}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => {
                                  setSelectedBooking(b);
                                  openChat(b.id);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <MessageSquare className="w-3 h-3" />
                                <span>Details &amp; 1-Min Chat</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'profile' && (
              <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs max-w-2xl">
                <h2 className="font-bold text-base text-stone-900 mb-4">My Pandit Profile</h2>
                {profileMsg && (
                  <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium">
                    {profileMsg}
                  </div>
                )}
                <form onSubmit={handleSaveMyProfile} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-stone-700 mb-1">Full Name</label>
                      <input
                        value={profileForm.fullName}
                        onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                        className="w-full border border-stone-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-stone-700 mb-1">Experience (Years)</label>
                      <input
                        type="number"
                        value={profileForm.experienceYears}
                        onChange={(e) => setProfileForm({ ...profileForm, experienceYears: e.target.value })}
                        className="w-full border border-stone-300 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-stone-700 mb-1">City</label>
                      <input
                        value={profileForm.city}
                        onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                        className="w-full border border-stone-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-stone-700 mb-1">State</label>
                      <input
                        value={profileForm.state}
                        onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                        className="w-full border border-stone-300 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Languages</label>
                    <input
                      value={profileForm.languages}
                      onChange={(e) => setProfileForm({ ...profileForm, languages: e.target.value })}
                      className="w-full border border-stone-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Specializations</label>
                    <input
                      value={profileForm.specializations}
                      onChange={(e) => setProfileForm({ ...profileForm, specializations: e.target.value })}
                      className="w-full border border-stone-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Bio &amp; Qualifications</label>
                    <textarea
                      rows={3}
                      value={profileForm.bio}
                      onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                      className="w-full border border-stone-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <button type="submit" className="px-5 py-2.5 bg-amber-600 text-white font-bold rounded-xl">
                    Update My Profile
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'posts' && (
              <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs space-y-4">
                <h2 className="font-bold text-base text-stone-900">My Spiritual Posts (Submitted for Admin Approval)</h2>
                <form onSubmit={handleCreatePost} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <input
                    placeholder="Post Title"
                    value={postForm.title}
                    onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                    className="border border-stone-300 rounded-xl px-3 py-2"
                  />
                  <select
                    value={postForm.category}
                    onChange={(e) => setPostForm({ ...postForm, category: e.target.value })}
                    className="border border-stone-300 rounded-xl px-3 py-2"
                  >
                    <option>Puja Information</option>
                    <option>Spiritual Articles</option>
                    <option>Mantras</option>
                    <option>Festival &amp; Vrat</option>
                  </select>
                  <button type="submit" className="bg-amber-600 text-white font-bold rounded-xl px-4 py-2">
                    Submit for Approval
                  </button>
                  <textarea
                    rows={2}
                    placeholder="Content..."
                    value={postForm.content}
                    onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
                    className="sm:col-span-3 border border-stone-300 rounded-xl px-3 py-2"
                  />
                </form>
                <div className="space-y-2 text-xs">
                  {posts.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl border border-stone-200 flex justify-between">
                      <div>
                        <p className="font-bold text-stone-900">{p.title}</p>
                        <p className="text-stone-500">{p.category}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-bold h-fit">
                        {p.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
                <h2 className="font-bold text-base text-stone-900 mb-4">Customer Reviews &amp; Ratings</h2>
                {reviews.length === 0 ? (
                  <p className="text-xs text-stone-500">No verified customer reviews yet.</p>
                ) : (
                  <div className="space-y-3">
                    {reviews.map((r) => (
                      <div key={r.id} className="p-3 rounded-xl bg-amber-50 border border-amber-100 text-xs">
                        <div className="flex items-center gap-1 font-bold text-amber-700">
                          <Star className="w-3.5 h-3.5 fill-amber-500" /> {r.rating} / 5
                        </div>
                        <p className="text-stone-700 mt-1">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="font-bold text-base text-stone-900">Personal Notification Center</h2>
                  <button
                    onClick={handleMarkAllRead}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold"
                  >
                    Mark All Read
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-stone-500">No personal notifications yet.</p>
                ) : (
                  <div className="space-y-2">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-3 rounded-xl border text-xs ${
                          n.isRead ? 'bg-white border-stone-200' : 'bg-amber-50 border-amber-300'
                        }`}
                      >
                        <div className="flex justify-between">
                          <span className="font-bold text-stone-900">{n.title}</span>
                          <span className="text-[10px] text-stone-400">{new Date(n.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="text-stone-600 mt-1">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {(activeTab === 'support' || activeTab === 'settings') && (
              <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs text-xs space-y-2">
                <h2 className="font-bold text-base text-stone-900">
                  {activeTab === 'support' ? 'Help & Support' : 'Account & Notification Settings'}
                </h2>
                <p className="text-stone-600">
                  Verification Status: <strong>{overview?.pandit?.verificationStatus}</strong> • City: <strong>{overview?.pandit?.city}</strong>
                </p>
                <p className="text-stone-500">
                  For schedule changes or verification updates, contact DevSutra Admin Support.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Booking Detail + 1-Minute Free Live Chat Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 border border-stone-200 shadow-xl text-xs">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-base font-bold text-stone-900">
                {selectedBooking.puja?.title || 'Assigned Ceremony'} (#{selectedBooking.bookingNumber})
              </h3>
              <button onClick={() => setSelectedBooking(null)} className="text-stone-400 hover:text-stone-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div className="bg-stone-50 p-3 rounded-xl border border-stone-200">
                <span className="text-stone-500 block">Devotee Name &amp; Contact</span>
                <p className="font-bold text-stone-900 mt-0.5">{selectedBooking.customer?.fullName}</p>
                <p className="text-stone-600">{selectedBooking.customer?.phoneNumber || 'Contact authorized on confirm'}</p>
              </div>
              <div className="bg-stone-50 p-3 rounded-xl border border-stone-200">
                <span className="text-stone-500 block">Schedule &amp; Status</span>
                <p className="font-bold text-stone-900 mt-0.5">
                  {String(selectedBooking.bookingDate || '').slice(0, 10)} • {selectedBooking.timeSlot}
                </p>
                <p className="text-amber-700 font-bold">{selectedBooking.status}</p>
              </div>
              <div className="sm:col-span-2 bg-stone-50 p-3 rounded-xl border border-stone-200">
                <span className="text-stone-500 block">Complete Address</span>
                <p className="text-stone-800 mt-0.5">{selectedBooking.address?.fullAddress}</p>
                {selectedBooking.address?.mapsUrl && (
                  <a
                    href={selectedBooking.address.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-amber-700 font-bold underline mt-1"
                  >
                    <MapPin className="w-3 h-3" /> Get Directions
                  </a>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-5">
              <button onClick={() => updateBookingStatus(selectedBooking.id, 'CONFIRMED')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold">Accept</button>
              <button onClick={() => updateBookingStatus(selectedBooking.id, 'IN_PROGRESS')} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold">Start Puja</button>
              <button onClick={() => updateBookingStatus(selectedBooking.id, 'COMPLETED')} className="px-3 py-1.5 rounded-lg bg-stone-900 text-white font-bold">Mark Completed</button>
              <button onClick={() => updateBookingStatus(selectedBooking.id, 'CANCELLED')} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold">Reject</button>
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-stone-900">1-Minute Free Live Chat</span>
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">
                  {chatState?.expired ? 'Session Ended' : `00:${String(chatState?.remainingSeconds ?? 60).padStart(2, '0')} remaining`}
                </span>
              </div>
              <div className="bg-stone-50 rounded-xl p-3 h-36 overflow-y-auto space-y-2 mb-3 border border-stone-200">
                {(chatState?.messages || []).map((m: any) => (
                  <div
                    key={m.id}
                    className={`p-2 rounded-lg max-w-[80%] ${
                      m.senderRole === 'PANDIT' ? 'bg-amber-600 text-white ml-auto' : 'bg-white border text-stone-900'
                    }`}
                  >
                    {m.message}
                  </div>
                ))}
              </div>
              {chatState?.expired ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                  <p className="text-emerald-900 mb-2">Your free 1-minute chat session has ended.</p>
                  {chatState?.whatsappUrl && (
                    <a
                      href={chatState.whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block bg-emerald-700 text-white px-4 py-2 rounded-lg font-bold"
                    >
                      Continue Conversation on WhatsApp
                    </a>
                  )}
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Type message..."
                    className="flex-1 border border-stone-300 rounded-lg px-3 py-2"
                  />
                  <button onClick={sendChat} className="bg-amber-600 text-white px-4 py-2 rounded-lg font-bold">
                    Send
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </PanditLayout>
  );
}

export default function PanditDashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-stone-500">Loading DevSutra Pandit Portal...</div>}>
      <PanditDashboardContent />
    </Suspense>
  );
}
