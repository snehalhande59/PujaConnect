'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { getClientToken } from '@/lib/auth';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  Users,
  ShieldCheck,
  UserCheck,
  Calendar,
  CalendarClock,
  Clock,
  CheckCircle2,
  Flame,
  Sparkles,
  Package,
  ShoppingBag,
  ShoppingCart,
  IndianRupee,
  AlertCircle,
  RefreshCw,
  Download,
  PlusCircle,
  Search,
  Eye,
  Star,
  TrendingUp,
  Check,
  X,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Activity,
} from 'lucide-react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

type ChartPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

interface RevenuePoint {
  label: string;
  revenue: number;
  bookings: number;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    customers: { total: 0, active: 0, newThisMonth: 0 },
    pandits: { total: 0, active: 0, inactive: 0, pending: 0, approved: 0, rejected: 0, averageRating: '0.0' },
    pujas: { total: 0, kitsTotal: 0, horoscopeServicesTotal: 0 },
    store: { totalProducts: 0, totalKits: 0, totalOrders: 0, lowStockCount: 0, outOfStockCount: 0 },
    astrology: { kundaliGenerated: 0, horoscopeViews: 0, kundaliMatchingRequests: 0, myHoroscopeUsage: 0, activeRules: 0 },
    bookings: { total: 0, todayBookings: 0, pending: 0, confirmed: 0, completed: 0, cancelled: 0 },
    payments: { total: 0, successful: 0, pending: 0, failed: 0, totalRevenue: 0 },
  });

  const [revenueSeries, setRevenueSeries] = useState<Record<ChartPeriod, RevenuePoint[]>>({
    daily: [],
    weekly: [],
    monthly: [],
    yearly: [],
  });

  const [recentBookings, setRecentBookings] = useState<any[]>([]);
  const [panditPerformance, setPanditPerformance] = useState<any[]>([]);
  const [popularPujas, setPopularPujas] = useState<any[]>([]);
  const [pendingPandits, setPendingPandits] = useState<any[]>([]);

  const [chartPeriod, setChartPeriod] = useState<ChartPeriod>('monthly');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>('ALL');
  const [bookingSortAsc, setBookingSortAsc] = useState(false);
  const [bookingPage, setBookingPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState<Date>(new Date());
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
  const [rejectingPanditId, setRejectingPanditId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showAddPanditModal, setShowAddPanditModal] = useState(false);
  const [panditForm, setPanditForm] = useState({
    fullName: '',
    email: '',
    phoneNumber: '+91 ',
    experienceYears: 10,
    languages: 'Marathi, Hindi, Sanskrit',
    specializations: 'Satyanarayan Mahapuja, Griha Pravesh, Rudrabhishek',
    city: 'Pune',
    state: 'Maharashtra',
    basePrice: 2500,
    bio: 'Vedic scholar trained in traditional Gurukul with authentic Vidhi execution.',
  });

  const fetchDashboardData = useCallback(async (silent = false) => {
    const token = getClientToken();
    if (!token) return;

    try {
      if (!silent) setLoading(true);
      else setIsRefreshing(true);

      const t = `_t=${Date.now()}`;
      const [statsRes, pendingRes] = await Promise.all([
        fetch(`${API_BASE_URL}/admin/dashboard/stats?${t}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_BASE_URL}/admin/pandits/pending?${t}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (statsRes.ok) {
        const json = await statsRes.json();
        const p = json.data?.data || json.data || json;
        setStats({
          customers: {
            total: Number(p.customers?.total || 0),
            active: Number(p.customers?.active || 0),
            newThisMonth: Number(p.customers?.newThisMonth || 0),
          },
          pandits: {
            total: Number(p.pandits?.total || 0),
            active: Number(p.pandits?.active || p.pandits?.approved || 0),
            inactive: Number(p.pandits?.inactive || 0),
            pending: Number(p.pandits?.pending || 0),
            approved: Number(p.pandits?.approved || 0),
            rejected: Number(p.pandits?.rejected || 0),
            averageRating: String(p.pandits?.averageRating || '0.0'),
          },
          pujas: {
            total: Number(p.pujas?.total || 0),
            kitsTotal: Number(p.pujas?.kitsTotal || p.store?.totalKits || 0),
            horoscopeServicesTotal: Number(p.pujas?.horoscopeServicesTotal || p.astrology?.activeRules || 0),
          },
          store: {
            totalProducts: Number(p.store?.totalProducts || 0),
            totalKits: Number(p.store?.totalKits || p.pujas?.kitsTotal || 0),
            totalOrders: Number(p.store?.totalOrders || 0),
            lowStockCount: Number(p.store?.lowStockCount || 0),
            outOfStockCount: Number(p.store?.outOfStockCount || 0),
          },
          astrology: {
            kundaliGenerated: Number(p.astrology?.kundaliGenerated || 0),
            horoscopeViews: Number(p.astrology?.horoscopeViews || 0),
            kundaliMatchingRequests: Number(p.astrology?.kundaliMatchingRequests || 0),
            myHoroscopeUsage: Number(p.astrology?.myHoroscopeUsage || 0),
            activeRules: Number(p.astrology?.activeRules || 0),
          },
          bookings: {
            total: Number(p.bookings?.total || 0),
            todayBookings: Number(p.bookings?.todayBookings || 0),
            pending: Number(p.bookings?.pending || 0),
            confirmed: Number(p.bookings?.confirmed || 0),
            completed: Number(p.bookings?.completed || 0),
            cancelled: Number(p.bookings?.cancelled || 0),
          },
          payments: {
            total: Number(p.payments?.total || 0),
            successful: Number(p.payments?.successful || 0),
            pending: Number(p.payments?.pending || 0),
            failed: Number(p.payments?.failed || 0),
            totalRevenue: Number(p.payments?.totalRevenue || 0),
          },
        });

        if (p.revenueSeries) {
          setRevenueSeries({
            daily: Array.isArray(p.revenueSeries.daily) ? p.revenueSeries.daily : [],
            weekly: Array.isArray(p.revenueSeries.weekly) ? p.revenueSeries.weekly : [],
            monthly: Array.isArray(p.revenueSeries.monthly) ? p.revenueSeries.monthly : [],
            yearly: Array.isArray(p.revenueSeries.yearly) ? p.revenueSeries.yearly : [],
          });
        }
        if (Array.isArray(p.recentBookings)) setRecentBookings(p.recentBookings);
        if (Array.isArray(p.panditPerformance)) setPanditPerformance(p.panditPerformance);
        if (Array.isArray(p.popularPujas)) setPopularPujas(p.popularPujas);
      } else {
        setMessage({
          type: 'error',
          text: `Unable to sync dashboard statistics right now (HTTP ${statsRes.status}). Please retry.`,
        });
      }

      if (pendingRes.ok) {
        const pj = await pendingRes.json();
        const plist = pj.data?.data || pj.data || pj;
        if (Array.isArray(plist)) setPendingPandits(plist);
      }

      setLastSynced(new Date());
    } catch (err) {
      console.error('Admin dashboard fetch error:', err);
      setMessage({
        type: 'error',
        text: 'Unable to reach DevSutra backend right now. Please check your connection and retry.',
      });
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
    const timer = setInterval(() => fetchDashboardData(true), 15000);
    return () => clearInterval(timer);
  }, [fetchDashboardData]);

  const handleApprovePandit = async (id: string, name: string) => {
    if (!confirm(`Approve and verify Pt. ${name}?`)) return;
    const token = getClientToken();
    try {
      setActionLoading(id);
      const res = await fetch(`${API_BASE_URL}/admin/pandits/${id}/verify`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Verification request failed.');
      setMessage({ type: 'success', text: `Pt. ${name} verified successfully.` });
      await fetchDashboardData(true);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Approval failed.' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectPandit = async () => {
    if (!rejectionReason.trim() || !rejectingPanditId) return;
    const token = getClientToken();
    try {
      setActionLoading(rejectingPanditId);
      const res = await fetch(`${API_BASE_URL}/admin/pandits/${rejectingPanditId}/reject`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectionReason.trim() }),
      });
      if (!res.ok) throw new Error('Rejection failed.');
      setMessage({ type: 'success', text: 'Pandit application rejected.' });
      setRejectingPanditId(null);
      setRejectionReason('');
      await fetchDashboardData(true);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Rejection failed.' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleAddPanditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getClientToken();
    try {
      setActionLoading('create-pandit');
      const res = await fetch(`${API_BASE_URL}/admin/pandits`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: panditForm.fullName.trim(),
          email: panditForm.email.trim(),
          phoneNumber: panditForm.phoneNumber.trim(),
          experienceYears: Number(panditForm.experienceYears),
          languages: panditForm.languages.split(',').map((s) => s.trim()).filter(Boolean),
          specializations: panditForm.specializations.split(',').map((s) => s.trim()).filter(Boolean),
          city: panditForm.city.trim(),
          state: panditForm.state.trim(),
          basePrice: Number(panditForm.basePrice),
          bio: panditForm.bio.trim(),
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || 'Failed to add Pandit.');
      }
      setMessage({ type: 'success', text: `Pt. ${panditForm.fullName} added and verified.` });
      setShowAddPanditModal(false);
      await fetchDashboardData(true);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to add Pandit.' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Booking Number', 'Customer', 'Puja', 'Pandit', 'Date', 'Total Amount', 'Booking Status'];
    const rows = recentBookings.map((b) => {
      const cust = b.customerProfile
        ? `${b.customerProfile.firstName || ''} ${b.customerProfile.lastName || ''}`.trim()
        : 'Devotee';
      const pandit = b.panditProfile?.fullName || 'Unassigned';
      const dateStr = b.pujaDate ? new Date(b.pujaDate).toISOString().slice(0, 10) : '';
      return [b.bookingNumber || b.id, cust, b.puja?.title || '', pandit, dateStr, b.totalAmount || 0, b.status || '']
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devsutra-dashboard-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    const list = recentBookings.filter((b) => {
      const cust = `${b.customerProfile?.firstName || ''} ${b.customerProfile?.lastName || ''}`.toLowerCase();
      const puja = (b.puja?.title || '').toLowerCase();
      const pandit = (b.panditProfile?.fullName || '').toLowerCase();
      const num = (b.bookingNumber || '').toLowerCase();
      const matchQ = !q || cust.includes(q) || puja.includes(q) || pandit.includes(q) || num.includes(q);
      const matchS = bookingStatusFilter === 'ALL' || b.status === bookingStatusFilter;
      return matchQ && matchS;
    });
    return [...list].sort((a, b) => {
      const da = new Date(a.createdAt || 0).getTime();
      const db = new Date(b.createdAt || 0).getTime();
      return bookingSortAsc ? da - db : db - da;
    });
  }, [recentBookings, bookingSearch, bookingStatusFilter, bookingSortAsc]);

  const pageSize = 5;
  const totalBookingPages = Math.max(1, Math.ceil(filteredBookings.length / pageSize));
  const paginatedBookings = filteredBookings.slice((bookingPage - 1) * pageSize, bookingPage * pageSize);

  // 14 Required KPI Overview Cards
  const kpiCards = [
    { label: 'Total Customers', value: stats.customers.total, href: '/admin/customers', icon: Users, accent: 'text-teal-700 bg-teal-50 border-teal-100' },
    { label: 'Total Pandits', value: stats.pandits.total, href: '/admin/pandits', icon: ShieldCheck, accent: 'text-emerald-700 bg-emerald-50 border-emerald-100' },
    { label: 'Active Pandits', value: stats.pandits.active, href: '/admin/pandits', icon: UserCheck, accent: 'text-cyan-700 bg-cyan-50 border-cyan-100' },
    { label: 'Total Bookings', value: stats.bookings.total, href: '/admin/bookings', icon: Calendar, accent: 'text-indigo-700 bg-indigo-50 border-indigo-100' },
    { label: "Today's Bookings", value: stats.bookings.todayBookings, href: '/admin/bookings', icon: CalendarClock, accent: 'text-sky-700 bg-sky-50 border-sky-100' },
    { label: 'Pending Bookings', value: stats.bookings.pending, href: '/admin/bookings', icon: Clock, accent: 'text-amber-700 bg-amber-50 border-amber-100' },
    { label: 'Completed Bookings', value: stats.bookings.completed, href: '/admin/bookings', icon: CheckCircle2, accent: 'text-emerald-700 bg-emerald-50 border-emerald-100' },
    { label: 'Total Puja Services', value: stats.pujas.total, href: '/admin/pujas', icon: Flame, accent: 'text-orange-700 bg-orange-50 border-orange-100' },
    { label: 'Total Horoscope Services', value: stats.pujas.horoscopeServicesTotal, href: '/admin/horoscope', icon: Sparkles, accent: 'text-violet-700 bg-violet-50 border-violet-100' },
    { label: 'Total Puja Kits', value: stats.store.totalKits, href: '/admin/pujas?view=kits', icon: Package, accent: 'text-rose-700 bg-rose-50 border-rose-100' },
    { label: 'Total Products', value: stats.store.totalProducts, href: '/admin/products', icon: ShoppingBag, accent: 'text-teal-700 bg-teal-50 border-teal-100' },
    { label: 'Total Orders', value: stats.store.totalOrders, href: '/admin/orders', icon: ShoppingCart, accent: 'text-blue-700 bg-blue-50 border-blue-100' },
    { label: 'Total Revenue', value: `₹${stats.payments.totalRevenue.toLocaleString('en-IN')}`, href: '/admin/payments', icon: IndianRupee, accent: 'text-emerald-800 bg-emerald-50 border-emerald-200' },
    { label: 'Pending Payments', value: stats.payments.pending, href: '/admin/payments', icon: AlertCircle, accent: 'text-amber-700 bg-amber-50 border-amber-200' },
  ];

  // Booking Status Breakdown
  const totalStatusCount = Math.max(
    1,
    stats.bookings.pending + stats.bookings.confirmed + stats.bookings.completed + stats.bookings.cancelled,
  );
  const bookingStatuses = [
    { label: 'Completed', count: stats.bookings.completed, pct: Math.round((stats.bookings.completed / totalStatusCount) * 100), color: '#0D9488', bg: 'bg-teal-500' },
    { label: 'Confirmed', count: stats.bookings.confirmed, pct: Math.round((stats.bookings.confirmed / totalStatusCount) * 100), color: '#2563EB', bg: 'bg-blue-500' },
    { label: 'Pending', count: stats.bookings.pending, pct: Math.round((stats.bookings.pending / totalStatusCount) * 100), color: '#D97706', bg: 'bg-amber-500' },
    { label: 'Cancelled', count: stats.bookings.cancelled, pct: Math.round((stats.bookings.cancelled / totalStatusCount) * 100), color: '#E11D48', bg: 'bg-rose-500' },
  ];

  // Chart calculations
  const activeSeries = revenueSeries[chartPeriod] || [];
  const maxRevenue = Math.max(1, ...activeSeries.map((pt) => pt.revenue));
  const chartTotalRev = activeSeries.reduce((s, pt) => s + pt.revenue, 0);
  const chartTotalBookings = activeSeries.reduce((s, pt) => s + pt.bookings, 0);

  return (
    <AdminLayout pendingPanditsCount={stats.pandits.pending}>
      <div className="space-y-6">
        {/* Page Header + Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              DevSutra Admin Dashboard
            </h1>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-teal-500" />
              <span>Real-time analytics from PostgreSQL • Synced {lastSynced.toLocaleTimeString()}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold shadow-2xs transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => fetchDashboardData(true)}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold shadow-2xs transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-teal-600 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Refresh Data</span>
            </button>
            <button
              onClick={() => setShowAddPanditModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2F2F] hover:bg-[#164242] text-white text-xs font-semibold shadow-sm transition cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5 text-teal-300" />
              <span>Add Pandit</span>
            </button>
          </div>
        </div>

        {/* Status Banner */}
        {message && (
          <div
            className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between ${
              message.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <span>{message.text}</span>
            <button onClick={() => setMessage(null)} className="p-1 hover:opacity-75 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 14 Clickable KPI Cards */}
        <section aria-label="Platform Overview KPIs">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3.5">
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  href={card.href}
                  className="group bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-teal-400 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${card.accent}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-teal-600 transition" />
                  </div>
                  <div>
                    <div className="text-xl font-bold text-slate-900 tracking-tight">
                      {loading ? '—' : card.value}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 mt-0.5 leading-snug">
                      {card.label}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Main Analytics Section: Revenue Overview Chart + Booking Status */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Interactive Revenue Overview Chart (8 Cols) */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-teal-600" />
                  <h2 className="text-base font-bold text-slate-900">Revenue Overview</h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Period Total: <span className="font-bold text-slate-900">₹{chartTotalRev.toLocaleString('en-IN')}</span> across {chartTotalBookings} bookings
                </p>
              </div>
              <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                {(['daily', 'weekly', 'monthly', 'yearly'] as ChartPeriod[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => setChartPeriod(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition cursor-pointer ${
                      chartPeriod === p
                        ? 'bg-white text-teal-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {activeSeries.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-xl">
                <TrendingUp className="w-7 h-7 text-slate-300 mb-2" />
                <span>No payment transactions recorded in this timeframe yet.</span>
              </div>
            ) : (
              <div className="relative h-60 pt-6 pb-2 flex items-end justify-between gap-3 px-2 border-b border-slate-100">
                {activeSeries.map((pt, idx) => {
                  const pctHeight = Math.max(6, Math.round((pt.revenue / maxRevenue) * 100));
                  const isHovered = hoveredIdx === idx;
                  return (
                    <div
                      key={pt.label}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="flex-1 flex flex-col items-center h-full justify-end group relative cursor-pointer"
                    >
                      {isHovered && (
                        <div className="absolute -top-2 z-20 bg-slate-900 text-white text-[10px] rounded-lg px-2.5 py-1.5 shadow-lg whitespace-nowrap pointer-events-none">
                          <div className="font-bold">₹{pt.revenue.toLocaleString('en-IN')}</div>
                          <div className="text-slate-300">{pt.bookings} bookings</div>
                        </div>
                      )}
                      <div className="w-full max-w-[44px] h-full flex items-end justify-center">
                        <div
                          style={{ height: `${pt.revenue > 0 ? pctHeight : 4}%` }}
                          className={`w-full rounded-t-xl transition-all duration-300 ${
                            pt.revenue > 0
                              ? isHovered
                                ? 'bg-teal-600'
                                : 'bg-gradient-to-t from-teal-700 to-teal-400'
                              : 'bg-slate-200'
                          }`}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 mt-2.5">{pt.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Booking Status Breakdown (4 Cols) */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900">Booking Status</h2>
                <Link href="/admin/bookings" className="text-xs font-semibold text-teal-700 hover:underline">
                  Manage →
                </Link>
              </div>
              {stats.bookings.total === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">No bookings available yet</div>
              ) : (
                <div className="space-y-4">
                  {/* Horizontal segmented progress bar */}
                  <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex">
                    {bookingStatuses.map((s) =>
                      s.pct > 0 ? (
                        <div
                          key={s.label}
                          style={{ width: `${s.pct}%`, backgroundColor: s.color }}
                          title={`${s.label}: ${s.count} (${s.pct}%)`}
                        />
                      ) : null,
                    )}
                  </div>
                  <div className="space-y-3 pt-1">
                    {bookingStatuses.map((s) => (
                      <div key={s.label} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5">
                          <span className={`w-2.5 h-2.5 rounded-full ${s.bg}`} />
                          <span className="font-medium text-slate-700">{s.label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{s.count}</span>
                          <span className="text-[11px] text-slate-400 w-10 text-right">({s.pct}%)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Total Ceremonies</span>
              <span className="font-bold text-slate-900 text-sm">{stats.bookings.total}</span>
            </div>
          </div>
        </section>

        {/* Pending Pandit Verification Queue (if any pending) */}
        {pendingPandits.length > 0 && (
          <section className="bg-amber-50/60 border border-amber-200 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-amber-950 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-700" />
                Pending Pandit Verifications ({pendingPandits.length})
              </h2>
              <Link href="/admin/pandits" className="text-xs font-semibold text-amber-800 hover:underline">
                View All Pandits →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {pendingPandits.slice(0, 3).map((pandit) => (
                <div key={pandit.id} className="bg-white rounded-xl p-4 border border-amber-200/70 flex flex-col justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">Pt. {pandit.fullName}</div>
                    <div className="text-xs text-slate-500">{pandit.city} • {pandit.experienceYears} yrs exp</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleApprovePandit(pandit.id, pandit.fullName)}
                      disabled={actionLoading === pandit.id}
                      className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      onClick={() => setRejectingPanditId(pandit.id)}
                      className="flex-1 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Secondary Section A: Recent Bookings Table */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Bookings</h2>
              <p className="text-xs text-slate-500">Live Puja & Pandit reservations from PostgreSQL</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={bookingSearch}
                  onChange={(e) => { setBookingSearch(e.target.value); setBookingPage(1); }}
                  placeholder="Filter bookings..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-teal-600"
                />
              </div>
              <select
                value={bookingStatusFilter}
                onChange={(e) => { setBookingStatusFilter(e.target.value); setBookingPage(1); }}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              <button
                onClick={() => setBookingSortAsc(!bookingSortAsc)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 font-medium cursor-pointer"
              >
                Sort: {bookingSortAsc ? 'Oldest' : 'Newest'}
              </button>
            </div>
          </div>

          {paginatedBookings.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
              No bookings available yet
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2.5 px-3">Booking ID</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3">Puja Name</th>
                      <th className="py-2.5 px-3">Assigned Pandit</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Payment</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedBookings.map((b) => {
                      const custName = b.customerProfile
                        ? `${b.customerProfile.firstName || ''} ${b.customerProfile.lastName || ''}`.trim() || 'Devotee'
                        : 'Devotee';
                      const panditName = b.panditProfile?.fullName ? `Pt. ${b.panditProfile.fullName}` : 'Unassigned';
                      const payStatus = b.payments?.[0]?.paymentStatus || 'PENDING';
                      return (
                        <tr key={b.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-3 font-mono font-semibold text-slate-800">
                            #{b.bookingNumber || b.id.slice(0, 8)}
                          </td>
                          <td className="py-3 px-3 font-medium text-slate-900">{custName}</td>
                          <td className="py-3 px-3 text-slate-700">{b.puja?.title || 'Puja'}</td>
                          <td className="py-3 px-3 text-slate-700">{panditName}</td>
                          <td className="py-3 px-3 text-slate-500">
                            {b.pujaDate ? new Date(b.pujaDate).toLocaleDateString('en-IN') : '—'}
                          </td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              payStatus === 'SUCCESS' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {payStatus}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              b.status === 'COMPLETED' ? 'bg-teal-50 text-teal-700'
                              : b.status === 'CONFIRMED' ? 'bg-blue-50 text-blue-700'
                              : b.status === 'CANCELLED' ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                            }`}>
                              {b.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              onClick={() => setSelectedBooking(b)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-700 font-semibold cursor-pointer"
                            >
                              <Eye className="w-3 h-3" /> View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-xs text-slate-500">
                <span>Page {bookingPage} of {totalBookingPages} ({filteredBookings.length} bookings)</span>
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={bookingPage <= 1}
                    onClick={() => setBookingPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    disabled={bookingPage >= totalBookingPages}
                    onClick={() => setBookingPage((p) => Math.min(totalBookingPages, p + 1))}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Secondary Sections B & C: Pandit Performance + Popular Puja Services */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Pandit Performance</h2>
              <Link href="/admin/pandits" className="text-xs font-semibold text-teal-700 hover:underline">View All →</Link>
            </div>
            {panditPerformance.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No Pandit records available yet</div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {panditPerformance.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">Pt. {p.fullName}</div>
                      <div className="text-slate-500 text-[11px]">{p.totalBookings} total • {p.completedBookings} completed</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {Number(p.rating || 0).toFixed(1)}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        p.verificationStatus === 'VERIFIED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {p.verificationStatus}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Popular Puja Services</h2>
              <Link href="/admin/pujas" className="text-xs font-semibold text-teal-700 hover:underline">Manage Pujas →</Link>
            </div>
            {popularPujas.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No Puja bookings data yet</div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {popularPujas.map((puja) => (
                  <div key={puja.id} className="py-3 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{puja.title}</div>
                      <div className="text-slate-500 text-[11px]">{puja.categoryName}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-slate-900">{puja.bookingsCount} bookings</div>
                      <div className="text-[11px] text-teal-700 font-semibold">₹{Number(puja.revenue || 0).toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Secondary Sections D, E, F: Astrology Analytics, Spiritual Store Analytics, Customer Activity */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* D. Astrology Analytics */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-600" /> Astrology Analytics
              </h2>
              <Link href="/admin/horoscope" className="text-xs font-semibold text-teal-700 hover:underline">Open →</Link>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Kundali Generated</span><span className="font-bold text-slate-900">{stats.astrology.kundaliGenerated}</span></div>
              <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Horoscope Views</span><span className="font-bold text-slate-900">{stats.astrology.horoscopeViews}</span></div>
              <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Kundali Matching Requests</span><span className="font-bold text-slate-900">{stats.astrology.kundaliMatchingRequests}</span></div>
              <div className="flex justify-between py-1.5"><span className="text-slate-600">My Horoscope Usage</span><span className="font-bold text-slate-900">{stats.astrology.myHoroscopeUsage}</span></div>
            </div>
          </div>

          {/* E. Spiritual Store Analytics */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-teal-600" /> Spiritual Store Analytics
              </h2>
              <Link href="/admin/products" className="text-xs font-semibold text-teal-700 hover:underline">Store →</Link>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Total Products</span><span className="font-bold text-slate-900">{stats.store.totalProducts}</span></div>
              <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Total Puja Kits</span><span className="font-bold text-slate-900">{stats.store.totalKits}</span></div>
              <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Total Orders</span><span className="font-bold text-slate-900">{stats.store.totalOrders}</span></div>
              <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Low Stock Items</span><span className="font-bold text-amber-600">{stats.store.lowStockCount}</span></div>
              <div className="flex justify-between py-1.5"><span className="text-slate-600">Out of Stock Items</span><span className="font-bold text-rose-600">{stats.store.outOfStockCount}</span></div>
            </div>
          </div>

          {/* F. Customer Activity */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" /> Customer Activity
              </h2>
              <Link href="/admin/customers" className="text-xs font-semibold text-teal-700 hover:underline">Directory →</Link>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Total Customers</span><span className="font-bold text-slate-900">{stats.customers.total}</span></div>
              <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">New Registrations (This Month)</span><span className="font-bold text-teal-700">{stats.customers.newThisMonth}</span></div>
              <div className="flex justify-between py-1.5"><span className="text-slate-600">Active Customers</span><span className="font-bold text-emerald-700">{stats.customers.active}</span></div>
            </div>
          </div>
        </section>

        {/* View Booking Details Modal */}
        {selectedBooking && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-base">
                  Booking #{selectedBooking.bookingNumber || selectedBooking.id.slice(0, 8)}
                </h3>
                <button onClick={() => setSelectedBooking(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="text-xs space-y-2 text-slate-700">
                <p><span className="font-semibold">Puja:</span> {selectedBooking.puja?.title}</p>
                <p><span className="font-semibold">Customer:</span> {selectedBooking.customerProfile?.firstName} {selectedBooking.customerProfile?.lastName}</p>
                <p><span className="font-semibold">Pandit:</span> {selectedBooking.panditProfile?.fullName || 'Unassigned'}</p>
                <p><span className="font-semibold">City:</span> {selectedBooking.city}</p>
                <p><span className="font-semibold">Total Amount:</span> ₹{Number(selectedBooking.totalAmount || 0).toLocaleString('en-IN')}</p>
                <p><span className="font-semibold">Status:</span> {selectedBooking.status}</p>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Link href="/admin/bookings" className="px-4 py-2 rounded-xl bg-[#0F2F2F] text-white text-xs font-semibold">
                  Open in Bookings
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Reject Pandit Modal */}
        {rejectingPanditId && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <h3 className="font-bold text-slate-900 text-base">Reject Pandit Application</h3>
              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Enter rejection reason..."
                className="w-full p-3 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-teal-600"
              />
              <div className="flex justify-end gap-2">
                <button onClick={() => setRejectingPanditId(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer">
                  Cancel
                </button>
                <button onClick={handleRejectPandit} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer">
                  Confirm Reject
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Pandit Modal */}
        {showAddPanditModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
            <form onSubmit={handleAddPanditSubmit} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-base">Add Verified Pandit</h3>
                <button type="button" onClick={() => setShowAddPanditModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <input required placeholder="Full Name" value={panditForm.fullName} onChange={(e) => setPanditForm({ ...panditForm, fullName: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input required type="email" placeholder="Email" value={panditForm.email} onChange={(e) => setPanditForm({ ...panditForm, email: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input required placeholder="Phone Number" value={panditForm.phoneNumber} onChange={(e) => setPanditForm({ ...panditForm, phoneNumber: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input required placeholder="City" value={panditForm.city} onChange={(e) => setPanditForm({ ...panditForm, city: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddPanditModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={actionLoading === 'create-pandit'} className="px-4 py-2 rounded-xl bg-[#0F2F2F] text-white text-xs font-semibold cursor-pointer">
                  Create & Verify Pandit
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
