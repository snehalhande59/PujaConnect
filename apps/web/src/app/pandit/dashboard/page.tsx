'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'pandits', label: 'Pandit Management', managerOnly: true },
  { id: 'bookings', label: 'Assigned Bookings' },
  { id: 'calendar', label: 'Booking Calendar' },
  { id: 'communication', label: 'Customer Communication' },
  { id: 'posts', label: 'My Posts' },
  { id: 'reviews', label: 'Reviews & Ratings' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'profile', label: 'My Profile' },
  { id: 'support', label: 'Help & Support' },
  { id: 'settings', label: 'Settings' },
];

export default function PanditDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overview, setOverview] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [chatState, setChatState] = useState<any>(null);
  const [chatInput, setChatInput] = useState('');
  const [reviews, setReviews] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Pandit Management state
  const [panditsList, setPanditsList] = useState<any[]>([]);
  const [panditSearch, setPanditSearch] = useState('');
  const [panditVerFilter, setPanditVerFilter] = useState('ALL');
  const [panditCityFilter, setPanditCityFilter] = useState('');
  const [panditPage, setPanditPage] = useState(1);
  const [panditTotal, setPanditTotal] = useState(0);
  const [panditModalMode, setPanditModalMode] = useState<'none' | 'add' | 'edit' | 'view'>('none');
  const [selectedPandit, setSelectedPandit] = useState<any>(null);
  const [panditForm, setPanditForm] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    city: '',
    state: 'Maharashtra',
    serviceAreas: '',
    experienceYears: '5',
    languages: 'Marathi, Hindi, Sanskrit',
    specializations: 'Satyanarayan Puja, Rudrabhishek',
    bio: '',
    password: '',
  });
  const [panditFormMsg, setPanditFormMsg] = useState('');

  const getToken = () => (typeof window !== 'undefined' ? localStorage.getItem('pandit_token') || '' : '');

  const loadData = useCallback(async () => {
    const token = getToken();
    if (!token) {
      router.push('/pandit/login');
      return;
    }
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      const [ovRes, bkRes, rvRes, ntRes, psRes] = await Promise.all([
        fetch(`${API_BASE}/pandit-dashboard/overview`, { headers }),
        fetch(`${API_BASE}/pandit-dashboard/bookings`, { headers }),
        fetch(`${API_BASE}/pandit-dashboard/reviews`, { headers }),
        fetch(`${API_BASE}/pandit-dashboard/notifications`, { headers }),
        fetch(`${API_BASE}/pandit-dashboard/posts`, { headers }),
      ]);
      if (ovRes.status === 401 || ovRes.status === 403) {
        router.push('/pandit/login');
        return;
      }
      const [ovRaw, bkRaw, rvRaw, ntRaw, psRaw] = await Promise.all([
        ovRes.json(),
        bkRes.json(),
        rvRes.json(),
        ntRes.json(),
        psRes.json(),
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
      setUnreadCount(Number(nt?.unreadCount ?? 0));
      setPosts(Array.isArray(ps?.items) ? ps.items : []);
    } finally {
      setLoading(false);
    }
  }, [router]);

  const pollLiveUpdates = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [ntRes, bkRes] = await Promise.all([
        fetch(`${API_BASE}/pandit-dashboard/notifications`, { headers }),
        fetch(`${API_BASE}/pandit-dashboard/bookings`, { headers }),
      ]);
      if (ntRes.ok) {
        const ntRaw = await ntRes.json();
        const nt = ntRaw?.data ?? ntRaw;
        setNotifications(Array.isArray(nt?.items) ? nt.items : []);
        setUnreadCount(Number(nt?.unreadCount ?? 0));
      }
      if (bkRes.ok) {
        const bkRaw = await bkRes.json();
        const bk = bkRaw?.data ?? bkRaw;
        setBookings(Array.isArray(bk?.items) ? bk.items : []);
      }
    } catch {}
  }, []);

  const loadPandits = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    const params = new URLSearchParams({ page: String(panditPage), limit: '10' });
    if (panditSearch.trim()) params.set('search', panditSearch.trim());
    if (panditVerFilter !== 'ALL') params.set('verificationStatus', panditVerFilter);
    if (panditCityFilter.trim()) params.set('city', panditCityFilter.trim());
    const res = await fetch(`${API_BASE}/pandit-dashboard/pandits?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const raw = await res.json();
      const data = raw?.data ?? raw;
      setPanditsList(Array.isArray(data?.items) ? data.items : []);
      setPanditTotal(Number(data?.total ?? 0));
    }
  }, [panditPage, panditSearch, panditVerFilter, panditCityFilter]);

  useEffect(() => {
    if (activeTab === 'pandits' && overview?.pandit?.canManagePandits) {
      loadPandits();
    }
  }, [activeTab, overview?.pandit?.canManagePandits, loadPandits]);

  const handleSavePandit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPanditFormMsg('');
    const token = getToken();
    const isEdit = panditModalMode === 'edit' && selectedPandit?.id;
    const url = isEdit
      ? `${API_BASE}/pandit-dashboard/pandits/${selectedPandit.id}`
      : `${API_BASE}/pandit-dashboard/pandits`;
    const res = await fetch(url, {
      method: isEdit ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        ...panditForm,
        experienceYears: Number(panditForm.experienceYears || 1),
      }),
    });
    const raw = await res.json();
    if (!res.ok) {
      setPanditFormMsg(raw?.message || 'Could not save Pandit');
      return;
    }
    setPanditModalMode('none');
    await loadPandits();
  };

  const togglePanditStatus = async (p: any) => {
    const token = getToken();
    await fetch(`${API_BASE}/pandit-dashboard/pandits/${p.id}/active`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ isActive: !p.isActive }),
    });
    await loadPandits();
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(pollLiveUpdates, 5000);
    return () => clearInterval(timer);
  }, [loadData, pollLiveUpdates]);

  const markNotifRead = async (id: string) => {
    const token = getToken();
    await fetch(`${API_BASE}/pandit-dashboard/notifications/${id}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    await pollLiveUpdates();
  };

  const markAllNotifsRead = async () => {
    const token = getToken();
    await fetch(`${API_BASE}/pandit-dashboard/notifications/read-all`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    await pollLiveUpdates();
  };

  const openNotificationTarget = async (n: any) => {
    if (!n.isRead) await markNotifRead(n.id);
    setNotifOpen(false);
    const match = String(n.link || '').match(/bookingId=([^&]+)/);
    if (match?.[1]) {
      const bookingId = match[1];
      const existing = bookings.find((b) => b.id === bookingId);
      if (existing) {
        setSelectedBooking(existing);
        openChat(existing.id);
        return;
      }
      const token = getToken();
      const res = await fetch(`${API_BASE}/pandit-dashboard/bookings/${bookingId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const raw = await res.json();
        const b = raw?.data ?? raw;
        setSelectedBooking(b);
        openChat(b.id);
      }
    }
  };

  const updateStatus = async (bookingId: string, status: string) => {
    const token = getToken();
    await fetch(`${API_BASE}/pandit-dashboard/bookings/${bookingId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    await loadData();
    if (selectedBooking?.id === bookingId) {
      setSelectedBooking((prev: any) => (prev ? { ...prev, status } : null));
    }
  };

  const openChat = async (bookingId: string) => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/pandit-dashboard/bookings/${bookingId}/chat`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const raw = await res.json();
    setChatState(raw?.data ?? raw);
  };

  const sendChat = async () => {
    if (!selectedBooking?.id || !chatInput.trim()) return;
    const token = getToken();
    const res = await fetch(`${API_BASE}/pandit-dashboard/bookings/${selectedBooking.id}/chat/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ message: chatInput.trim() }),
    });
    if (res.ok) {
      setChatInput('');
      await openChat(selectedBooking.id);
    } else {
      await openChat(selectedBooking.id);
    }
  };

  useEffect(() => {
    if (!chatState || chatState.expired || !selectedBooking?.id) return;
    const timer = setInterval(() => {
      openChat(selectedBooking.id);
    }, 3000);
    return () => clearInterval(timer);
  }, [chatState, selectedBooking?.id]);

  const counts = overview?.counts || {};

  return (
    <div className="min-h-screen bg-[#FDF8F2] flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b border-amber-200 px-4 py-3 flex justify-between items-center">
        <span className="font-bold text-amber-950">DevSutra Pandit</span>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-semibold"
        >
          Menu
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'block' : 'hidden'
        } md:block w-full md:w-64 bg-white border-r border-amber-200 p-4 flex-shrink-0`}
      >
        <div className="mb-6 hidden md:block">
          <h2 className="text-lg font-bold text-amber-950">DevSutra Pandit</h2>
          <p className="text-xs text-amber-700">{overview?.pandit?.fullName || 'Verified Pandit'}</p>
        </div>
        <nav className="space-y-1">
          {SIDEBAR_ITEMS.filter((item) => !item.managerOnly || overview?.pandit?.canManagePandits).map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                activeTab === item.id
                  ? 'bg-amber-900 text-white'
                  : 'text-amber-950 hover:bg-amber-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <button
          onClick={() => {
            localStorage.removeItem('pandit_token');
            router.push('/pandit/login');
          }}
          className="mt-6 w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50"
        >
          Sign Out
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        {/* Top Bar with Live Notification Bell */}
        <div className="flex justify-between items-center mb-6 relative">
          <div>
            <p className="text-xs text-amber-700 font-medium">Namaste, {overview?.pandit?.fullName || 'Panditji'}</p>
          </div>
          <div className="relative">
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="relative px-3 py-2 rounded-xl bg-white border border-amber-200 text-amber-950 text-xs font-semibold flex items-center gap-2 hover:bg-amber-50"
            >
              <span>🔔 Notifications</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                  {unreadCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-lg border border-amber-200 p-3 z-40">
                <div className="flex justify-between items-center pb-2 mb-2 border-b border-amber-100">
                  <span className="text-xs font-bold text-amber-950">Live Notifications ({unreadCount})</span>
                  {unreadCount > 0 && (
                    <button onClick={markAllNotifsRead} className="text-[11px] font-semibold text-amber-800 underline">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto space-y-2">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-gray-500 py-3 text-center">No notifications yet.</p>
                  ) : (
                    notifications.slice(0, 10).map((n) => (
                      <div
                        key={n.id}
                        onClick={() => openNotificationTarget(n)}
                        className={`p-2.5 rounded-xl cursor-pointer border text-xs ${
                          n.isRead ? 'bg-white border-amber-50' : 'bg-amber-50 border-amber-300'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-amber-950">{n.title}</span>
                          {!n.isRead && <span className="w-2 h-2 rounded-full bg-red-600" />}
                        </div>
                        <p className="text-gray-700 mt-1">{n.message}</p>
                        <p className="text-[10px] text-gray-400 mt-1">{String(n.createdAt).slice(0, 16).replace('T', ' ')}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-amber-800">Loading Pandit Dashboard...</p>
        ) : (
          <>
            {activeTab === 'pandits' && overview?.pandit?.canManagePandits && (
              <div className="bg-white rounded-2xl border border-amber-200 p-4 md:p-6 mb-6">
                <div className="flex flex-col md:flex-row justify-between md:items-center gap-3 mb-4">
                  <div>
                    <h2 className="text-lg font-bold text-amber-950">Pandit Management ({panditTotal})</h2>
                    <p className="text-xs text-amber-700">All database Pandit records • Synchronized with Admin Dashboard</p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedPandit(null);
                      setPanditFormMsg('');
                      setPanditForm({
                        fullName: '',
                        email: '',
                        phoneNumber: '',
                        city: '',
                        state: 'Maharashtra',
                        serviceAreas: '',
                        experienceYears: '5',
                        languages: 'Marathi, Hindi, Sanskrit',
                        specializations: 'Satyanarayan Puja, Rudrabhishek',
                        bio: '',
                        password: '',
                      });
                      setPanditModalMode('add');
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-900 text-white text-xs font-semibold"
                  >
                    + Add New Pandit
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                  <input
                    value={panditSearch}
                    onChange={(e) => { setPanditSearch(e.target.value); setPanditPage(1); }}
                    placeholder="Search name, email, mobile..."
                    className="border border-amber-200 rounded-xl px-3 py-2 text-xs"
                  />
                  <input
                    value={panditCityFilter}
                    onChange={(e) => { setPanditCityFilter(e.target.value); setPanditPage(1); }}
                    placeholder="Filter by city..."
                    className="border border-amber-200 rounded-xl px-3 py-2 text-xs"
                  />
                  <select
                    value={panditVerFilter}
                    onChange={(e) => { setPanditVerFilter(e.target.value); setPanditPage(1); }}
                    className="border border-amber-200 rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="ALL">All Verification Statuses</option>
                    <option value="PENDING">PENDING</option>
                    <option value="VERIFIED">VERIFIED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>

                {panditsList.length === 0 ? (
                  <p className="text-sm text-gray-500 py-6 text-center">No Pandits found.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-amber-100 text-amber-800">
                          <th className="py-2 pr-3">Full Name</th>
                          <th className="py-2 pr-3">Contact</th>
                          <th className="py-2 pr-3">Location</th>
                          <th className="py-2 pr-3">Exp</th>
                          <th className="py-2 pr-3">Verification</th>
                          <th className="py-2 pr-3">Account</th>
                          <th className="py-2">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {panditsList.map((p) => (
                          <tr key={p.id} className="border-b border-amber-50">
                            <td className="py-2.5 pr-3 font-semibold text-amber-950">{p.fullName}</td>
                            <td className="py-2.5 pr-3">
                              <div>{p.email}</div>
                              <div className="text-gray-500">{p.phoneNumber || '-'}</div>
                            </td>
                            <td className="py-2.5 pr-3">{p.city}, {p.state}</td>
                            <td className="py-2.5 pr-3">{p.experienceYears} yrs</td>
                            <td className="py-2.5 pr-3">
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                                {p.verificationStatus}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3">
                              <span className={`px-2 py-0.5 rounded font-semibold ${p.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>
                                {p.isActive ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="py-2.5 flex gap-2">
                              <button
                                onClick={() => { setSelectedPandit(p); setPanditModalMode('view'); }}
                                className="text-amber-900 underline font-semibold"
                              >
                                View
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedPandit(p);
                                  setPanditFormMsg('');
                                  setPanditForm({
                                    fullName: p.fullName || '',
                                    email: p.email || '',
                                    phoneNumber: p.phoneNumber || '',
                                    city: p.city || '',
                                    state: p.state || '',
                                    serviceAreas: Array.isArray(p.serviceAreas) ? p.serviceAreas.join(', ') : '',
                                    experienceYears: String(p.experienceYears || 1),
                                    languages: Array.isArray(p.languages) ? p.languages.join(', ') : '',
                                    specializations: Array.isArray(p.specializations) ? p.specializations.join(', ') : '',
                                    bio: p.bio || '',
                                    password: '',
                                  });
                                  setPanditModalMode('edit');
                                }}
                                className="text-blue-700 underline font-semibold"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => togglePanditStatus(p)}
                                className="text-gray-700 underline font-semibold"
                              >
                                {p.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="flex justify-between items-center mt-4 text-xs">
                  <button
                    disabled={panditPage <= 1}
                    onClick={() => setPanditPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded border border-amber-200 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span>Page {panditPage}</span>
                  <button
                    disabled={panditsList.length < 10}
                    onClick={() => setPanditPage((p) => p + 1)}
                    className="px-3 py-1.5 rounded border border-amber-200 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'dashboard' && (
              <div>
                <h1 className="text-2xl font-bold text-amber-950 mb-4">Pandit Overview</h1>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  {[
                    { label: 'Total Assigned', val: counts.totalAssigned ?? 0 },
                    { label: 'Pending Acceptance', val: counts.pendingAcceptance ?? 0 },
                    { label: 'Upcoming Pujas', val: counts.upcoming ?? 0 },
                    { label: "Today's Bookings", val: counts.today ?? 0 },
                    { label: 'In Progress', val: counts.inProgress ?? 0 },
                    { label: 'Completed Pujas', val: counts.completed ?? 0 },
                    { label: 'Cancelled', val: counts.cancelled ?? 0 },
                    { label: 'Average Rating', val: `${counts.averageRating ?? 4.8} ★` },
                  ].map((c) => (
                    <div key={c.label} className="bg-white rounded-xl p-4 border border-amber-200">
                      <p className="text-xs text-amber-700 font-medium">{c.label}</p>
                      <p className="text-2xl font-bold text-amber-950 mt-1">{c.val}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(activeTab === 'bookings' || activeTab === 'dashboard' || activeTab === 'calendar') && (
              <div className="bg-white rounded-2xl border border-amber-200 p-4 md:p-6 mb-6">
                <h2 className="text-lg font-bold text-amber-950 mb-4">Assigned Bookings</h2>
                {bookings.length === 0 ? (
                  <p className="text-sm text-gray-500">No bookings assigned yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-amber-100 text-xs text-amber-800">
                          <th className="py-2 pr-4">Booking ID</th>
                          <th className="py-2 pr-4">Puja</th>
                          <th className="py-2 pr-4">Customer</th>
                          <th className="py-2 pr-4">Date &amp; Time</th>
                          <th className="py-2 pr-4">Status</th>
                          <th className="py-2">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.map((b) => (
                          <tr key={b.id} className="border-b border-amber-50">
                            <td className="py-3 pr-4 font-mono text-xs">{b.bookingNumber || b.id.slice(0, 8)}</td>
                            <td className="py-3 pr-4 font-semibold">{b.puja?.title || 'Puja'}</td>
                            <td className="py-3 pr-4">{b.customer?.fullName}</td>
                            <td className="py-3 pr-4 text-xs">
                              {String(b.bookingDate || '').slice(0, 10)} • {b.timeSlot || 'Morning'}
                            </td>
                            <td className="py-3 pr-4">
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-xs font-semibold">
                                {b.status}
                              </span>
                            </td>
                            <td className="py-3">
                              <button
                                onClick={() => {
                                  setSelectedBooking(b);
                                  openChat(b.id);
                                }}
                                className="text-xs font-semibold text-amber-900 underline"
                              >
                                View &amp; Chat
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

            {activeTab === 'reviews' && (
              <div className="bg-white rounded-2xl border border-amber-200 p-6">
                <h2 className="text-lg font-bold text-amber-950 mb-4">Customer Reviews</h2>
                {reviews.length === 0 ? (
                  <p className="text-sm text-gray-500">No reviews yet.</p>
                ) : (
                  <div className="space-y-3">
                    {reviews.map((r) => (
                      <div key={r.id} className="p-3 rounded-xl bg-amber-50 border border-amber-100">
                        <p className="font-bold text-sm">{r.rating} ★</p>
                        <p className="text-sm text-gray-700 mt-1">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="bg-white rounded-2xl border border-amber-200 p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-amber-950">Notifications ({unreadCount} unread)</h2>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllNotifsRead}
                      className="px-3 py-1.5 rounded-lg bg-amber-900 text-white text-xs font-semibold"
                    >
                      Mark All as Read
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p className="text-sm text-gray-500">No notifications yet.</p>
                ) : (
                  <div className="space-y-2">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => openNotificationTarget(n)}
                        className={`p-3 rounded-xl border cursor-pointer ${
                          n.isRead ? 'bg-white border-amber-100' : 'bg-amber-50 border-amber-300'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <p className="font-semibold text-sm text-amber-950">{n.title}</p>
                          <span className="text-[11px] text-gray-400">{String(n.createdAt).slice(0, 16).replace('T', ' ')}</span>
                        </div>
                        <p className="text-xs text-gray-700 mt-1">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'posts' && (
              <div className="bg-white rounded-2xl border border-amber-200 p-6">
                <h2 className="text-lg font-bold text-amber-950 mb-4">My Spiritual Posts ({posts.length})</h2>
                <p className="text-sm text-gray-600">Posts submitted here go to Admin for approval before appearing in the Customer Feed.</p>
              </div>
            )}
          </>
        )}
      </main>

      {/* Booking Detail + 1-Minute Free Chat Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 border border-amber-200">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-lg font-bold text-amber-950">
                {selectedBooking.puja?.title || 'Booking Details'}
              </h3>
              <button onClick={() => setSelectedBooking(null)} className="text-sm font-semibold text-gray-500">
                Close ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mb-4">
              <div>
                <p className="text-xs text-amber-700 font-semibold">Customer</p>
                <p className="font-bold">{selectedBooking.customer?.fullName}</p>
                <p className="text-xs text-gray-600">{selectedBooking.customer?.phoneNumber}</p>
              </div>
              <div>
                <p className="text-xs text-amber-700 font-semibold">Schedule</p>
                <p>{String(selectedBooking.bookingDate || '').slice(0, 10)} • {selectedBooking.timeSlot}</p>
                <p className="text-xs font-semibold text-amber-900">Status: {selectedBooking.status}</p>
              </div>
              <div className="md:col-span-2">
                <p className="text-xs text-amber-700 font-semibold">Service Address</p>
                <p className="text-xs text-gray-700">{selectedBooking.address?.fullAddress}</p>
                {selectedBooking.address?.mapsUrl && (
                  <a
                    href={selectedBooking.address.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-amber-900 underline mt-1 inline-block"
                  >
                    Get Directions →
                  </a>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-5">
              <button onClick={() => updateStatus(selectedBooking.id, 'CONFIRMED')} className="px-3 py-1.5 rounded-lg bg-green-700 text-white text-xs font-semibold">Accept</button>
              <button onClick={() => updateStatus(selectedBooking.id, 'IN_PROGRESS')} className="px-3 py-1.5 rounded-lg bg-amber-700 text-white text-xs font-semibold">Start Puja</button>
              <button onClick={() => updateStatus(selectedBooking.id, 'COMPLETED')} className="px-3 py-1.5 rounded-lg bg-amber-900 text-white text-xs font-semibold">Mark Completed</button>
              <button onClick={() => updateStatus(selectedBooking.id, 'CANCELLED')} className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold">Reject</button>
            </div>

            {/* 1-Minute Free Live Chat */}
            <div className="border-t pt-4">
              <div className="flex justify-between items-center mb-2">
                <h4 className="font-bold text-sm text-amber-950">1-Minute Free Live Chat</h4>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                  {chatState?.expired
                    ? 'Session Ended'
                    : `00:${String(chatState?.remainingSeconds ?? 60).padStart(2, '0')} remaining`}
                </span>
              </div>

              <div className="bg-[#FDF8F2] rounded-xl p-3 h-40 overflow-y-auto space-y-2 mb-3 border border-amber-100">
                {(chatState?.messages || []).map((m: any) => (
                  <div
                    key={m.id}
                    className={`p-2 rounded-lg text-xs max-w-[80%] ${
                      m.senderRole === 'PANDIT' ? 'bg-amber-900 text-white ml-auto' : 'bg-white border text-gray-900'
                    }`}
                  >
                    {m.message}
                  </div>
                ))}
              </div>

              {chatState?.expired ? (
                <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-center">
                  <p className="text-xs text-green-900 mb-2">Your free 1-minute chat session has ended.</p>
                  {chatState?.whatsappUrl ? (
                    <a
                      href={chatState.whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block bg-green-700 text-white px-4 py-2 rounded-lg text-xs font-semibold"
                    >
                      Continue Conversation on WhatsApp
                    </a>
                  ) : (
                    <p className="text-xs text-gray-600">Customer WhatsApp number not available.</p>
                  )}
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Type message to customer..."
                    className="flex-1 border rounded-lg px-3 py-2 text-xs"
                  />
                  <button
                    onClick={sendChat}
                    className="bg-amber-900 text-white px-4 py-2 rounded-lg text-xs font-semibold"
                  >
                    Send
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Add / Edit / View Pandit Modal */}
      {panditModalMode !== 'none' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 border border-amber-200">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-lg font-bold text-amber-950">
                {panditModalMode === 'add'
                  ? 'Add New Pandit'
                  : panditModalMode === 'edit'
                    ? 'Edit Pandit Profile'
                    : selectedPandit?.fullName || 'Pandit Details'}
              </h3>
              <button onClick={() => setPanditModalMode('none')} className="text-sm font-semibold text-gray-500">
                Close ✕
              </button>
            </div>

            {panditModalMode === 'view' && selectedPandit ? (
              <div className="space-y-3 text-xs">
                <div><span className="font-bold text-amber-900">Email:</span> {selectedPandit.email}</div>
                <div><span className="font-bold text-amber-900">Mobile:</span> {selectedPandit.phoneNumber || '-'}</div>
                <div><span className="font-bold text-amber-900">Location:</span> {selectedPandit.city}, {selectedPandit.state}</div>
                <div><span className="font-bold text-amber-900">Service Areas:</span> {(selectedPandit.serviceAreas || []).join(', ')}</div>
                <div><span className="font-bold text-amber-900">Experience:</span> {selectedPandit.experienceYears} years</div>
                <div><span className="font-bold text-amber-900">Languages:</span> {(selectedPandit.languages || []).join(', ')}</div>
                <div><span className="font-bold text-amber-900">Specializations:</span> {(selectedPandit.specializations || []).join(', ')}</div>
                <div><span className="font-bold text-amber-900">Verification:</span> {selectedPandit.verificationStatus}</div>
                <div><span className="font-bold text-amber-900">Assigned Bookings:</span> {selectedPandit.assignedBookingsCount ?? 0}</div>
                <div><span className="font-bold text-amber-900">Bio:</span> {selectedPandit.bio || '-'}</div>
              </div>
            ) : (
              <form onSubmit={handleSavePandit} className="space-y-3 text-xs">
                {panditFormMsg && <p className="text-red-600 font-semibold">{panditFormMsg}</p>}
                <input
                  placeholder="Full Name *"
                  value={panditForm.fullName}
                  onChange={(e) => setPanditForm({ ...panditForm, fullName: e.target.value })}
                  required
                  className="w-full border border-amber-200 rounded-xl px-3 py-2"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="email"
                    placeholder="Email *"
                    value={panditForm.email}
                    disabled={panditModalMode === 'edit'}
                    onChange={(e) => setPanditForm({ ...panditForm, email: e.target.value })}
                    required
                    className="w-full border border-amber-200 rounded-xl px-3 py-2 disabled:bg-gray-100"
                  />
                  <input
                    placeholder="Mobile Number"
                    value={panditForm.phoneNumber}
                    onChange={(e) => setPanditForm({ ...panditForm, phoneNumber: e.target.value })}
                    className="w-full border border-amber-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    placeholder="City *"
                    value={panditForm.city}
                    onChange={(e) => setPanditForm({ ...panditForm, city: e.target.value })}
                    required
                    className="w-full border border-amber-200 rounded-xl px-3 py-2"
                  />
                  <input
                    placeholder="State *"
                    value={panditForm.state}
                    onChange={(e) => setPanditForm({ ...panditForm, state: e.target.value })}
                    required
                    className="w-full border border-amber-200 rounded-xl px-3 py-2"
                  />
                </div>
                <input
                  placeholder="Service Areas (comma separated)"
                  value={panditForm.serviceAreas}
                  onChange={(e) => setPanditForm({ ...panditForm, serviceAreas: e.target.value })}
                  className="w-full border border-amber-200 rounded-xl px-3 py-2"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="number"
                    placeholder="Experience (years)"
                    value={panditForm.experienceYears}
                    onChange={(e) => setPanditForm({ ...panditForm, experienceYears: e.target.value })}
                    className="w-full border border-amber-200 rounded-xl px-3 py-2"
                  />
                  <input
                    placeholder="Languages (comma separated)"
                    value={panditForm.languages}
                    onChange={(e) => setPanditForm({ ...panditForm, languages: e.target.value })}
                    className="w-full border border-amber-200 rounded-xl px-3 py-2"
                  />
                </div>
                <input
                  placeholder="Puja Specializations (comma separated)"
                  value={panditForm.specializations}
                  onChange={(e) => setPanditForm({ ...panditForm, specializations: e.target.value })}
                  className="w-full border border-amber-200 rounded-xl px-3 py-2"
                />
                <textarea
                  placeholder="Biography / Qualifications"
                  value={panditForm.bio}
                  onChange={(e) => setPanditForm({ ...panditForm, bio: e.target.value })}
                  rows={3}
                  className="w-full border border-amber-200 rounded-xl px-3 py-2"
                />
                {panditModalMode === 'add' && (
                  <input
                    type="password"
                    placeholder="Initial Login Password (optional, auto-generated if empty)"
                    value={panditForm.password}
                    onChange={(e) => setPanditForm({ ...panditForm, password: e.target.value })}
                    className="w-full border border-amber-200 rounded-xl px-3 py-2"
                  />
                )}
                <button
                  type="submit"
                  className="w-full bg-amber-900 text-white py-2.5 rounded-xl font-semibold"
                >
                  {panditModalMode === 'add' ? 'Save New Pandit (Pending Admin Verification)' : 'Update Pandit Profile'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
