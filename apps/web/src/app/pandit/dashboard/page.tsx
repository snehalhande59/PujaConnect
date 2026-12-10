'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Dashboard' },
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
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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
      setPosts(Array.isArray(ps?.items) ? ps.items : []);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
          {SIDEBAR_ITEMS.map((item) => (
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
        {loading ? (
          <p className="text-sm text-amber-800">Loading Pandit Dashboard...</p>
        ) : (
          <>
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
                <h2 className="text-lg font-bold text-amber-950 mb-4">Notifications</h2>
                {notifications.length === 0 ? (
                  <p className="text-sm text-gray-500">No notifications yet.</p>
                ) : (
                  <div className="space-y-2">
                    {notifications.map((n) => (
                      <div key={n.id} className="p-3 rounded-xl border border-amber-100">
                        <p className="font-semibold text-sm text-amber-950">{n.title}</p>
                        <p className="text-xs text-gray-600">{n.body}</p>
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
    </div>
  );
}
