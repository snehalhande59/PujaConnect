'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Search,
  Eye,
  Loader2,
  AlertCircle,
  RefreshCw,
  Plus,
  Edit,
  MapPin,
  CheckCircle2,
  Star,
  X,
  Check,
  Lock,
} from 'lucide-react';
import PanditLayout, { getPanditAuthToken } from '@/components/pandit/PanditLayout';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

export default function PanditManagementPage() {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'VERIFIED' | 'REJECTED'>('ALL');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'true' | 'false'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [specFilter, setSpecFilter] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'fullName' | 'experienceYears' | 'city'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);
  const limit = 10;

  const [pandits, setPandits] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [forbiddenMsg, setForbiddenMsg] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [modalMode, setModalMode] = useState<'none' | 'add' | 'edit' | 'view'>('none');
  const [selectedPandit, setSelectedPandit] = useState<any>(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    city: '',
    state: 'Maharashtra',
    serviceAreas: '',
    experienceYears: '5',
    languages: 'Marathi, Hindi, Sanskrit',
    specializations: 'Satyanarayan Puja, Rudrabhishek, Griha Pravesh',
    bio: '',
    avatarUrl: '',
    password: '',
  });

  const fetchPandits = useCallback(async () => {
    const token = getPanditAuthToken();
    if (!token) return;
    setLoading(true);
    setForbiddenMsg('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        sortOrder,
      });
      if (statusFilter !== 'ALL') params.set('verificationStatus', statusFilter);
      if (activeFilter !== 'ALL') params.set('isActive', activeFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (cityFilter.trim()) params.set('city', cityFilter.trim());
      if (specFilter.trim()) params.set('specialization', specFilter.trim());

      const res = await fetch(`${API_BASE_URL}/pandit-dashboard/pandits?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 403) {
        const err = await res.json().catch(() => ({}));
        setForbiddenMsg(
          err?.message || 'Pandit Management permission is required from Admin to view all Pandits.',
        );
        setPandits([]);
        setTotalCount(0);
        return;
      }

      const raw = await res.json();
      const data = raw?.data ?? raw;
      setPandits(Array.isArray(data?.items) ? data.items : []);
      setTotalCount(Number(data?.total ?? 0));
    } catch {
      setBanner({ type: 'error', text: 'Failed to load Pandits from PostgreSQL.' });
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, activeFilter, searchQuery, cityFilter, specFilter, sortBy, sortOrder]);

  useEffect(() => {
    fetchPandits();
  }, [fetchPandits]);

  const openAddModal = () => {
    setSelectedPandit(null);
    setForm({
      fullName: '',
      email: '',
      phoneNumber: '',
      city: '',
      state: 'Maharashtra',
      serviceAreas: '',
      experienceYears: '5',
      languages: 'Marathi, Hindi, Sanskrit',
      specializations: 'Satyanarayan Puja, Rudrabhishek, Griha Pravesh',
      bio: '',
      avatarUrl: '',
      password: '',
    });
    setModalMode('add');
  };

  const openEditModal = async (p: any) => {
    const token = getPanditAuthToken();
    setSelectedPandit(p);
    let detail = p;
    try {
      const res = await fetch(`${API_BASE_URL}/pandit-dashboard/pandits/${p.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const raw = await res.json();
        detail = raw?.data ?? raw;
        setSelectedPandit(detail);
      }
    } catch {}
    setForm({
      fullName: detail.fullName || '',
      email: detail.email || '',
      phoneNumber: detail.phoneNumber || '',
      city: detail.city || '',
      state: detail.state || 'Maharashtra',
      serviceAreas: Array.isArray(detail.serviceAreas) ? detail.serviceAreas.join(', ') : '',
      experienceYears: String(detail.experienceYears ?? 1),
      languages: Array.isArray(detail.languages) ? detail.languages.join(', ') : '',
      specializations: Array.isArray(detail.specializations) ? detail.specializations.join(', ') : '',
      bio: detail.bio || '',
      avatarUrl: detail.avatarUrl || '',
      password: '',
    });
    setModalMode('edit');
  };

  const openViewModal = async (p: any) => {
    const token = getPanditAuthToken();
    setSelectedPandit(p);
    setModalMode('view');
    try {
      const res = await fetch(`${API_BASE_URL}/pandit-dashboard/pandits/${p.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const raw = await res.json();
        setSelectedPandit(raw?.data ?? raw);
      }
    } catch {}
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getPanditAuthToken();
    if (!token) return;
    setActionLoading('submit');
    setBanner(null);
    try {
      const isEdit = modalMode === 'edit' && selectedPandit?.id;
      const url = isEdit
        ? `${API_BASE_URL}/pandit-dashboard/pandits/${selectedPandit.id}`
        : `${API_BASE_URL}/pandit-dashboard/pandits`;

      const res = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          experienceYears: Number(form.experienceYears || 1),
        }),
      });
      const raw = await res.json();
      if (!res.ok) {
        throw new Error(raw?.message || 'Failed to save Pandit.');
      }

      setModalMode('none');
      setBanner({
        type: 'success',
        text: isEdit
          ? `Pt. ${form.fullName} updated and personal notification sent.`
          : `Pt. ${form.fullName} added (Pending Admin Verification) and personal Welcome notification sent!`,
      });
      await fetchPandits();
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Save operation failed.' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleActive = async (p: any) => {
    const token = getPanditAuthToken();
    if (!token) return;
    setActionLoading(p.id);
    try {
      const res = await fetch(`${API_BASE_URL}/pandit-dashboard/pandits/${p.id}/active`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isActive: !p.isActive }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      setBanner({
        type: 'success',
        text: `Pt. ${p.fullName} is now ${!p.isActive ? 'ACTIVE' : 'INACTIVE'}. Personal notification sent.`,
      });
      await fetchPandits();
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Status update failed.' });
    } finally {
      setActionLoading(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  return (
    <PanditLayout activeModule="pandits">
      <div className="space-y-6">
        {/* Top Enterprise Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
              Pandit Verification &amp; Directory
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Complete database Pandit directory, onboarding, profile management &amp; Admin-synchronized records
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchPandits()}
              className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border border-stone-200"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-600' : ''}`} />
              <span>Refresh</span>
            </button>
            {!forbiddenMsg && (
              <button
                onClick={openAddModal}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Pandit</span>
              </button>
            )}
          </div>
        </div>

        {banner && (
          <div
            className={`p-4 rounded-xl text-xs flex items-center justify-between shadow-xs ${
              banner.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {banner.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span className="font-medium">{banner.text}</span>
            </div>
            <button onClick={() => setBanner(null)} className="font-bold text-stone-500 hover:text-stone-800">
              Dismiss
            </button>
          </div>
        )}

        {forbiddenMsg ? (
          <div className="bg-white border border-amber-200 rounded-2xl p-8 text-center space-y-3">
            <Lock className="w-10 h-10 text-amber-600 mx-auto" />
            <h3 className="text-base font-bold text-stone-900">Admin Permission Required</h3>
            <p className="text-xs text-stone-600 max-w-md mx-auto">{forbiddenMsg}</p>
          </div>
        ) : (
          <>
            {/* Status Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 bg-white p-2 rounded-2xl border border-stone-200 shadow-xs">
              {[
                { key: 'ALL', label: 'All Pandits' },
                { key: 'PENDING', label: 'Pending Verification' },
                { key: 'VERIFIED', label: 'Approved / Verified' },
                { key: 'REJECTED', label: 'Rejected' },
              ].map((t) => (
                <button
                  key={t.key}
                  onClick={() => {
                    setStatusFilter(t.key as any);
                    setPage(1);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                    statusFilter === t.key
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Filters Bar */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
              <div className="relative md:col-span-2">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name, email, mobile..."
                  className="w-full bg-white border border-stone-300 rounded-xl pl-9 pr-3 py-2 text-stone-900 focus:outline-none focus:border-amber-600"
                />
              </div>
              <div className="relative">
                <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  value={cityFilter}
                  onChange={(e) => {
                    setCityFilter(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter city..."
                  className="w-full bg-white border border-stone-300 rounded-xl pl-9 pr-3 py-2 text-stone-900 focus:outline-none focus:border-amber-600"
                />
              </div>
              <select
                value={activeFilter}
                onChange={(e) => {
                  setActiveFilter(e.target.value as any);
                  setPage(1);
                }}
                className="border border-stone-300 rounded-xl px-3 py-2 bg-white text-stone-800"
              >
                <option value="ALL">All Account Status</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </select>
              <select
                value={`${sortBy}:${sortOrder}`}
                onChange={(e) => {
                  const [f, d] = e.target.value.split(':');
                  setSortBy(f as any);
                  setSortOrder(d as any);
                }}
                className="border border-stone-300 rounded-xl px-3 py-2 bg-white text-stone-800"
              >
                <option value="createdAt:desc">Newest First</option>
                <option value="createdAt:asc">Oldest First</option>
                <option value="fullName:asc">Name A → Z</option>
                <option value="experienceYears:desc">Most Experienced</option>
              </select>
            </div>

            {/* Data Table */}
            <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-xs">
              {loading ? (
                <div className="py-20 text-center">
                  <Loader2 className="w-8 h-8 text-amber-600 animate-spin mx-auto mb-3" />
                  <p className="text-xs text-stone-500">Loading Pandit records from PostgreSQL...</p>
                </div>
              ) : pandits.length === 0 ? (
                <div className="py-16 text-center text-xs text-stone-500 space-y-3">
                  <ShieldCheck className="w-10 h-10 text-stone-300 mx-auto" />
                  <p className="font-bold text-stone-700 text-sm">No Pandit records found</p>
                  <button
                    onClick={openAddModal}
                    className="px-4 py-2 bg-amber-600 text-white font-bold rounded-xl text-xs"
                  >
                    + Add New Pandit
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-stone-700">
                    <thead className="bg-stone-50 text-stone-500 uppercase text-[10px] font-bold border-b border-stone-200 tracking-wider">
                      <tr>
                        <th className="p-4">Pandit &amp; Location</th>
                        <th className="p-4">Mobile &amp; Email</th>
                        <th className="p-4">Exp &amp; Languages</th>
                        <th className="p-4">Specializations</th>
                        <th className="p-4">Verification</th>
                        <th className="p-4">Account</th>
                        <th className="p-4">Created</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {pandits.map((p) => (
                        <tr key={p.id} className="hover:bg-stone-50/80 transition">
                          <td className="p-4">
                            <div className="font-bold text-stone-900 text-sm">Pt. {p.fullName}</div>
                            <div className="text-[11px] text-stone-500 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3" />
                              {p.city}, {p.state}
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="font-medium text-stone-800">{p.email}</div>
                            <div className="text-[11px] text-stone-500 mt-0.5">{p.phoneNumber || 'N/A'}</div>
                          </td>
                          <td className="p-4">
                            <div className="font-semibold text-stone-900">{p.experienceYears || 1} Yrs Exp</div>
                            <div className="text-[11px] text-stone-500 mt-0.5">
                              {(p.languages || []).join(', ')}
                            </div>
                          </td>
                          <td className="p-4 max-w-[180px]">
                            <span className="text-[11px] text-stone-700 line-clamp-2">
                              {(p.specializations || []).join(', ')}
                            </span>
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                                p.verificationStatus === 'VERIFIED'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : p.verificationStatus === 'REJECTED'
                                    ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {p.verificationStatus}
                            </span>
                          </td>
                          <td className="p-4">
                            <button
                              onClick={() => handleToggleActive(p)}
                              disabled={actionLoading === p.id}
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                                p.isActive
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {p.isActive ? 'ACTIVE' : 'INACTIVE'}
                            </button>
                          </td>
                          <td className="p-4 text-[11px] text-stone-500">
                            {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '-'}
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => openViewModal(p)}
                                className="p-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg transition cursor-pointer"
                                title="View Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => openEditModal(p)}
                                className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg transition cursor-pointer"
                                title="Edit Pandit"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between text-xs text-stone-600">
                <span>
                  Showing {pandits.length} of {totalCount} Pandits (Page {page} of {totalPages})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 disabled:opacity-50 font-semibold"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 disabled:opacity-50 font-semibold"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add / Edit / View Modal */}
      {modalMode !== 'none' && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-stone-200 rounded-2xl p-6 max-w-xl w-full space-y-4 shadow-xl text-xs text-stone-800 my-8">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-bold text-sm text-stone-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                {modalMode === 'add'
                  ? 'Add New Pandit Account'
                  : modalMode === 'edit'
                    ? `Edit Pt. ${selectedPandit?.fullName || ''}`
                    : `Pt. ${selectedPandit?.fullName || 'Pandit'} Details`}
              </h3>
              <button onClick={() => setModalMode('none')} className="text-stone-400 hover:text-stone-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMode === 'view' && selectedPandit ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 bg-stone-50 p-3 rounded-xl border border-stone-200">
                  <div><span className="text-stone-500 block">Pandit ID</span><span className="font-mono font-bold">{selectedPandit.id}</span></div>
                  <div><span className="text-stone-500 block">Verification Status</span><span className="font-bold text-amber-800">{selectedPandit.verificationStatus}</span></div>
                  <div><span className="text-stone-500 block">Email</span><span className="font-semibold">{selectedPandit.email}</span></div>
                  <div><span className="text-stone-500 block">Mobile</span><span className="font-semibold">{selectedPandit.phoneNumber || 'N/A'}</span></div>
                  <div><span className="text-stone-500 block">Location</span><span className="font-semibold">{selectedPandit.city}, {selectedPandit.state}</span></div>
                  <div><span className="text-stone-500 block">Experience</span><span className="font-semibold">{selectedPandit.experienceYears} Years</span></div>
                  <div><span className="text-stone-500 block">Assigned Bookings</span><span className="font-semibold">{selectedPandit.assignedBookingsCount ?? 0}</span></div>
                  <div><span className="text-stone-500 block">Completed Bookings</span><span className="font-semibold">{selectedPandit.completedBookingsCount ?? 0}</span></div>
                </div>
                <div><span className="font-bold text-stone-700">Languages:</span> {(selectedPandit.languages || []).join(', ')}</div>
                <div><span className="font-bold text-stone-700">Specializations:</span> {(selectedPandit.specializations || []).join(', ')}</div>
                <div><span className="font-bold text-stone-700">Service Areas:</span> {(selectedPandit.serviceAreas || []).join(', ')}</div>
                <div><span className="font-bold text-stone-700">Biography &amp; Qualifications:</span> {selectedPandit.bio || 'N/A'}</div>
                {Array.isArray(selectedPandit.reviews) && selectedPandit.reviews.length > 0 && (
                  <div className="border-t pt-3">
                    <p className="font-bold text-stone-800 mb-2 flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> Recent Reviews
                    </p>
                    {selectedPandit.reviews.map((r: any) => (
                      <div key={r.id} className="p-2 bg-amber-50 rounded-lg border border-amber-100 mb-1.5">
                        <span className="font-bold">{r.rating} ★</span> — {r.comment}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Full Name *</label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Pt. Ramesh Kulkarni"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 focus:outline-none focus:border-amber-600"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Email *</label>
                    <input
                      type="email"
                      required
                      disabled={modalMode === 'edit'}
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 disabled:bg-stone-100"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Mobile Number *</label>
                    <input
                      required
                      value={form.phoneNumber}
                      onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                      placeholder="+91 9876543210"
                      className="w-full px-3 py-2 rounded-xl border border-stone-300"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">City *</label>
                    <input
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">State *</label>
                    <input
                      required
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Experience (Yrs) *</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={form.experienceYears}
                      onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Service Areas (comma separated)</label>
                  <input
                    value={form.serviceAreas}
                    onChange={(e) => setForm({ ...form, serviceAreas: e.target.value })}
                    placeholder="Kothrud, Deccan, Shivajinagar"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Languages</label>
                    <input
                      value={form.languages}
                      onChange={(e) => setForm({ ...form, languages: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">Specializations</label>
                    <input
                      value={form.specializations}
                      onChange={(e) => setForm({ ...form, specializations: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Qualifications &amp; Biography</label>
                  <textarea
                    rows={2}
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
                {modalMode === 'add' && (
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">
                      Account Password (auto-generated if blank)
                    </label>
                    <input
                      type="password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Set initial password..."
                      className="w-full px-3 py-2 rounded-xl border border-stone-300"
                    />
                  </div>
                )}
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalMode('none')}
                    className="px-4 py-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading === 'submit'}
                    className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center gap-1.5"
                  >
                    {actionLoading === 'submit' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>{modalMode === 'edit' ? 'Save Profile Changes' : 'Save New Pandit'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </PanditLayout>
  );
}
