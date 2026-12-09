'use client';

import { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import DevSutraLogo from '@/components/ui/DevSutraLogo';
import {
  FileBarChart,
  ShieldCheck,
  Users,
  Calendar,
  CalendarDays,
  IndianRupee,
  Sparkles,
  Layers,
  Package,
  ShoppingBag,
  Star,
  LifeBuoy,
  Tag,
  TrendingUp,
  Settings,
  Bell,
  Check,
  Clock,
  LogOut,
  Lock,
  Menu,
  X,
  XCircle,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  Database,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Flame,
  CreditCard,
  BarChart3,
  Gem,
} from 'lucide-react';
import { getSavedUserProfile, clearClientSession, AuthUser, getClientToken } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

interface AdminLayoutProps {
  children: ReactNode;
  pendingPanditsCount?: number;
}

interface NavSection {
  title: string;
  items: {
    name: string;
    href: string;
    icon: any;
    showBadge?: boolean;
  }[];
}

const navSections: NavSection[] = [
  {
    title: 'OVERVIEW',
    items: [
      { name: 'Dashboard', href: '/admin/dashboard', icon: FileBarChart },
      { name: 'Sales & Revenue Analytics', href: '/admin/reports', icon: TrendingUp },
    ],
  },
  {
    title: 'MANAGEMENT',
    items: [
      { name: 'Customers', href: '/admin/customers', icon: Users },
      { name: 'Pandits', href: '/admin/pandits', icon: ShieldCheck, showBadge: true },
      { name: 'Bookings', href: '/admin/bookings', icon: Calendar },
      { name: 'Puja Management', href: '/admin/pujas', icon: Flame },
      { name: 'Astrology / Horoscope', href: '/admin/horoscope', icon: Sparkles },
      { name: 'Puja Kits', href: '/admin/pujas?view=kits', icon: Package },
      { name: 'Gemstone Management', href: '/admin/gemstones', icon: Gem },
      { name: 'Products', href: '/admin/products', icon: ShoppingBag },
      { name: 'Categories', href: '/admin/categories', icon: Layers },
      { name: 'Orders', href: '/admin/orders', icon: Package },
      { name: 'Payments', href: '/admin/payments', icon: CreditCard },
    ],
  },
  {
    title: 'ENGAGEMENT',
    items: [
      { name: 'Coupons', href: '/admin/coupons', icon: Tag },
      { name: 'Feed Management', href: '/admin/feed', icon: Sparkles },
      { name: 'Reviews & Ratings', href: '/admin/reviews', icon: Star },
      { name: 'Notifications', href: '/admin/notifications', icon: Bell, showBadge: true },
      { name: 'Support Tickets', href: '/admin/support', icon: LifeBuoy },
      { name: 'Calendar', href: '/admin/calendar', icon: CalendarDays },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { name: 'Reports', href: '/admin/reports', icon: BarChart3 },
      { name: 'Admin Settings', href: '/admin/settings', icon: Settings },
    ],
  },
];

export default function AdminLayout({ children, pendingPanditsCount = 0 }: AdminLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [adminUser, setAdminUser] = useState<AuthUser | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [livePendingCount, setLivePendingCount] = useState<number>(pendingPanditsCount);
  const [loginAlert, setLoginAlert] = useState<{ id: string; name: string; contact: string; method: string; time: string } | null>(null);
  const [cancellationAlert, setCancellationAlert] = useState<{ id: string; bookingNumber: string; customer: string; puja: string; reason: string; time: string } | null>(null);
  const [newBookingAlert, setNewBookingAlert] = useState<{ id: string; bookingNumber: string; customer: string; pandit: string; puja: string; amount: number; time: string } | null>(null);
  const [newReviewAlert, setNewReviewAlert] = useState<{ id: string; name: string; rating: number; comment: string; time: string } | null>(null);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState<number>(0);
  const [recentNotifications, setRecentNotifications] = useState<any[]>([]);
  const [notificationDropdownOpen, setNotificationDropdownOpen] = useState<boolean>(false);

  useEffect(() => {
    const user = getSavedUserProfile();
    const token = getClientToken();
    if (!user || !token || user.role !== 'ADMIN') {
      router.push('/admin/login');
      return;
    }
    setAdminUser(user);
    setAuthorized(true);

    // Fetch live pending pandits count
    fetch(`${API_BASE_URL}/admin/pandits/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.pending === 'number') {
          setLivePendingCount(data.pending);
        } else if (data?.data && typeof data.data.pending === 'number') {
          setLivePendingCount(data.data.pending);
        }
      })
      .catch(() => {});

    // Live customer login & booking cancellation detection polling (alerts Admin in real time)
    const pollAdminAlerts = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/admin/dashboard/stats?_t=${Date.now()}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (res.ok) {
          const json = await res.json();
          const payload = json.data?.data || json.data || json;
          const now = Date.now();

          // 1. Check Customer Logins
          const customers = payload.recentCustomers;
          if (Array.isArray(customers) && customers.length > 0) {
            const recent = customers.find((c: any) => {
              if (!c.lastLoginAt) return false;
              const diffMinutes = (now - new Date(c.lastLoginAt).getTime()) / (1000 * 60);
              return diffMinutes < 15; // Active login in last 15 mins
            });

            if (recent) {
              const alertKey = `alerted_login_${recent.id}_${recent.lastLoginAt}`;
              if (typeof window !== 'undefined' && !sessionStorage.getItem(alertKey)) {
                sessionStorage.setItem(alertKey, '1');
                setLoginAlert({
                  id: recent.id,
                  name: `${recent.firstName || 'Devotee'} ${recent.lastName || ''}`.trim(),
                  contact: recent.user?.email || recent.user?.phoneNumber || 'Customer Account',
                  method: recent.lastLoginMethod || 'EMAIL_OTP',
                  time: new Date(recent.lastLoginAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                });
              }
            }
          }

          // 2. Check Cancelled Bookings or Newly Created Bookings (Real-time updates)
          const bookings = payload.recentBookings;
          if (Array.isArray(bookings) && bookings.length > 0) {
            // Check for new bookings created in last 30 mins
            const newest = bookings.find((b: any) => {
              if (b.status === 'CANCELLED') return false;
              const ts = new Date(b.createdAt).getTime();
              const diffMinutes = (now - ts) / (1000 * 60);
              return diffMinutes < 30;
            });

            if (newest) {
              const alertKey = `alerted_newbooking_${newest.id}_${newest.createdAt}`;
              if (typeof window !== 'undefined' && !sessionStorage.getItem(alertKey)) {
                sessionStorage.setItem(alertKey, '1');
                setNewBookingAlert({
                  id: newest.id,
                  bookingNumber: newest.bookingNumber || newest.id.slice(0, 8),
                  customer: `${newest.customerProfile?.firstName || 'Devotee'} ${newest.customerProfile?.lastName || ''}`.trim(),
                  pandit: newest.panditProfile?.fullName || 'Assigned Scholar',
                  puja: newest.puja?.title || 'Vedic Ceremony',
                  amount: Number(newest.totalAmount || 0),
                  time: new Date(newest.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                });
              }
            }

            // Check for cancellations
            const cancelled = bookings.find((b: any) => {
              if (b.status !== 'CANCELLED') return false;
              const ts = new Date(b.updatedAt || b.createdAt).getTime();
              const diffMinutes = (now - ts) / (1000 * 60);
              return diffMinutes < 60; // Cancelled in last 60 mins
            });

            if (cancelled) {
              const alertKey = `alerted_cancel_${cancelled.id}_${cancelled.updatedAt}`;
              if (typeof window !== 'undefined' && !sessionStorage.getItem(alertKey)) {
                sessionStorage.setItem(alertKey, '1');
                setCancellationAlert({
                  id: cancelled.id,
                  bookingNumber: cancelled.bookingNumber || cancelled.id.slice(0, 8),
                  customer: `${cancelled.customerProfile?.firstName || 'Devotee'} ${cancelled.customerProfile?.lastName || ''}`.trim(),
                  puja: cancelled.puja?.title || 'Vedic Ceremony',
                  reason: cancelled.cancellationReason || 'Cancelled by devotee',
                  time: new Date(cancelled.updatedAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                });
              }
            }
          }

          // 3. Check New Devotee Reviews
          const reviews = payload.recentReviews;
          if (Array.isArray(reviews) && reviews.length > 0) {
            const latestReview = reviews[0];
            if (latestReview?.createdAt) {
              const diffMinutes = (now - new Date(latestReview.createdAt).getTime()) / (1000 * 60);
              if (diffMinutes < 30) {
                const alertKey = `alerted_review_${latestReview.id}_${latestReview.createdAt}`;
                if (typeof window !== 'undefined' && !sessionStorage.getItem(alertKey)) {
                  sessionStorage.setItem(alertKey, '1');
                  setNewReviewAlert({
                    id: latestReview.id,
                    name: `${latestReview.customer?.customerProfile?.firstName || 'Devotee'} ${latestReview.customer?.customerProfile?.lastName || ''}`.trim(),
                    rating: latestReview.rating || 5,
                    comment: latestReview.comment || 'Good ritual experience',
                    time: new Date(latestReview.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  });
                }
              }
            }
          }
          // 4. Check Live Unread Notifications
          fetch(`${API_BASE_URL}/admin/notifications?_t=${Date.now()}`, {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((nData) => {
              if (nData) {
                const notifs = nData.data?.notifications || nData.notifications || nData.data || [];
                const unread = nData.data?.unreadCount ?? nData.unreadCount ?? 0;
                setRecentNotifications(Array.isArray(notifs) ? notifs.slice(0, 5) : []);
                setUnreadNotificationsCount(typeof unread === 'number' ? unread : 0);
              }
            })
            .catch(() => {});
        }
      } catch (err) {}
    };

    const interval = setInterval(pollAdminAlerts, 8000);
    pollAdminAlerts();
    return () => clearInterval(interval);
  }, [router]);

  const handleMarkNotificationRead = async (id: string, link?: string) => {
    const token = getClientToken();
    try {
      setRecentNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadNotificationsCount((c) => Math.max(0, c - 1));
      await fetch(`${API_BASE_URL}/admin/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotificationDropdownOpen(false);
      if (link) router.push(link);
    } catch (err) {}
  };

  const handleMarkAllNotificationsRead = async () => {
    const token = getClientToken();
    try {
      setRecentNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotificationsCount(0);
      await fetch(`${API_BASE_URL}/admin/notifications/read-all`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {}
  };

  const handleSignOut = () => {
    clearClientSession();
    router.push('/admin/login');
  };

  if (!authorized) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 text-stone-700 font-sans">
        <div className="text-center space-y-3 bg-white p-8 rounded-2xl border border-stone-200 shadow-sm max-w-sm w-full">
          <Lock className="w-8 h-8 text-amber-600 animate-bounce mx-auto" />
          <h2 className="font-bold text-stone-900 text-sm">DevSutra Admin Console</h2>
          <p className="text-xs text-stone-500">Verifying Administrative Privileges...</p>
        </div>
      </div>
    );
  }

  const allNavItems = navSections.flatMap((s) => s.items);
  const matchedSearchItems = globalSearch.trim()
    ? allNavItems.filter((item) =>
        item.name.toLowerCase().includes(globalSearch.trim().toLowerCase()),
      )
    : [];

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-slate-800 flex font-sans">
      {/* Dark Teal Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-[#0F2F2F] text-teal-50 border-r border-teal-900/60 transition-all duration-200 ease-in-out md:sticky md:top-0 md:h-screen shrink-0 ${
          sidebarCollapsed ? 'md:w-20' : 'md:w-64'
        } w-64 ${mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'}`}
      >
        {/* Sidebar Brand */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-teal-800/60 shrink-0">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center shrink-0">
              <DevSutraLogo variant="icon" size="sm" showTagline={false} />
            </div>
            {!sidebarCollapsed && (
              <div className="truncate">
                <h1 className="font-bold text-base text-white tracking-tight leading-none">
                  DevSutra
                </h1>
                <span className="text-[10px] text-teal-300 font-semibold tracking-wider uppercase block mt-1">
                  Admin Console
                </span>
              </div>
            )}
          </Link>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-teal-200 hover:bg-teal-800/60"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-thin">
          {navSections.map((section) => (
            <div key={section.title} className="space-y-1">
              {!sidebarCollapsed && (
                <div className="text-[10px] font-bold uppercase tracking-widest text-teal-300/70 px-3 py-1">
                  {section.title}
                </div>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const baseHref = item.href.split('?')[0];
                  const isActive =
                    pathname === baseHref ||
                    (baseHref !== '/admin/dashboard' &&
                      !item.href.includes('?') &&
                      pathname?.startsWith(baseHref));

                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      title={sidebarCollapsed ? item.name : undefined}
                      className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition-all cursor-pointer ${
                        isActive
                          ? 'bg-teal-500/20 text-white font-semibold border border-teal-400/30 shadow-sm'
                          : 'text-teal-100/80 hover:bg-teal-800/50 hover:text-white font-medium border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-teal-300' : 'text-teal-300/70 group-hover:text-teal-200'
                          }`}
                        />
                        {!sidebarCollapsed && <span className="truncate">{item.name}</span>}
                      </div>
                      {!sidebarCollapsed && item.showBadge && livePendingCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-900 font-extrabold text-[10px]">
                          {livePendingCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {!sidebarCollapsed && (
          <div className="p-3 border-t border-teal-800/60 text-[11px] text-teal-300/70 flex items-center justify-between">
            <span>DevSutra Enterprise v2.0</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="API Online" />
          </div>
        )}
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top White SaaS Navigation Bar */}
        <header className="h-16 border-b border-slate-200 bg-white sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition"
              aria-label="Toggle navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden md:inline-flex p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label="Toggle sidebar width"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>

            {/* Functional Global Search Bar */}
            <div className="relative w-full max-w-md hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && matchedSearchItems.length > 0) {
                    router.push(matchedSearchItems[0].href);
                    setGlobalSearch('');
                  }
                }}
                placeholder="Search modules, bookings, pandits, pujas..."
                className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 transition text-slate-800 placeholder:text-slate-400"
              />
              {searchFocused && matchedSearchItems.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden divide-y divide-slate-100">
                  {matchedSearchItems.slice(0, 6).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.name}
                        onMouseDown={() => {
                          router.push(item.href);
                          setGlobalSearch('');
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-xs hover:bg-teal-50 flex items-center justify-between text-slate-700 cursor-pointer"
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <Icon className="w-3.5 h-3.5 text-teal-600" />
                          {item.name}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 font-semibold shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <Database className="w-3 h-3 text-emerald-600" />
              <span>PostgreSQL Connected</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-xs shrink-0">
            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button
                onClick={() => setNotificationDropdownOpen(!notificationDropdownOpen)}
                className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition border border-slate-200/70 cursor-pointer"
                title="Notifications"
                aria-label="View notifications"
              >
                <Bell className="w-4 h-4 text-slate-600" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white font-extrabold text-[9px] flex items-center justify-center shadow-xs">
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </span>
                )}
              </button>

              {notificationDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden text-xs text-slate-800">
                  <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-teal-700" />
                      <span className="font-bold text-slate-900 text-sm">Notifications</span>
                      {unreadNotificationsCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-teal-100 text-teal-800 font-bold text-[10px]">
                          {unreadNotificationsCount} New
                        </span>
                      )}
                    </div>
                    {unreadNotificationsCount > 0 && (
                      <button
                        onClick={handleMarkAllNotificationsRead}
                        className="text-[11px] text-teal-700 hover:text-teal-900 font-bold hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {recentNotifications.length === 0 ? (
                      <div className="p-8 text-center text-slate-400">
                        <Bell className="w-8 h-8 mx-auto mb-1 text-slate-300" />
                        <p className="font-semibold text-slate-700 text-xs">No Notifications</p>
                        <p className="text-[11px] text-slate-400">All system events are up to date</p>
                      </div>
                    ) : (
                      recentNotifications.map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => handleMarkNotificationRead(notif.id, notif.link || '/admin/notifications')}
                          className={`p-3 hover:bg-slate-50 transition cursor-pointer flex items-start gap-3 ${
                            !notif.isRead ? 'bg-teal-50/40' : ''
                          }`}
                        >
                          <div className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-teal-600" style={{ opacity: notif.isRead ? 0 : 1 }} />
                          <div className="flex-1 space-y-0.5">
                            <p className="font-bold text-slate-900 text-xs leading-snug">{notif.title}</p>
                            <p className="text-slate-600 text-[11px] line-clamp-2 leading-relaxed">{notif.message}</p>
                            <span className="text-[10px] text-slate-400 block pt-0.5">
                              {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-2.5 bg-slate-50 border-t border-slate-200 text-center">
                    <Link
                      href="/admin/notifications"
                      onClick={() => setNotificationDropdownOpen(false)}
                      className="text-teal-700 hover:text-teal-900 font-bold text-xs inline-flex items-center gap-1"
                    >
                      <span>View all notifications</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Admin Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-[#0F2F2F] text-white font-bold text-xs flex items-center justify-center">
                  {(adminUser?.email?.[0] || 'A').toUpperCase()}
                </div>
                <div className="text-left hidden sm:block">
                  <span className="font-bold text-slate-900 text-xs block leading-tight">Administrator</span>
                  <span className="text-[10px] text-slate-500 block leading-tight">{adminUser?.email || 'admin@devsutra.in'}</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden py-1.5 text-xs">
                  <Link
                    href="/admin/settings"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-50 font-medium"
                  >
                    <Settings className="w-3.5 h-3.5 text-slate-500" />
                    Admin Settings
                  </Link>
                  <Link
                    href="/"
                    target="_blank"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-50 font-medium"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                    Live Marketplace
                  </Link>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    onClick={handleSignOut}
                    className="w-full text-left flex items-center gap-2 px-4 py-2 text-rose-600 hover:bg-rose-50 font-semibold cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>

      {/* Live New Ceremony Booking Slide-in Popup Alert */}
      {newBookingAlert && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-white border-2 border-emerald-500 rounded-2xl p-4 shadow-2xl flex items-start gap-3 animate-fade-in">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="flex-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-stone-900 text-sm">✨ New Booking Created!</span>
              <button
                onClick={() => setNewBookingAlert(null)}
                className="text-stone-400 hover:text-stone-700 p-0.5 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-stone-400 font-mono text-[10px] mt-0.5">
              Ref: #{newBookingAlert.bookingNumber}
            </p>
            <p className="text-stone-900 text-xs font-bold">{newBookingAlert.puja}</p>
            <p className="text-stone-600 text-[11px]">
              Devotee: <span className="font-semibold text-stone-900">{newBookingAlert.customer}</span>
            </p>
            <p className="text-stone-600 text-[11px]">
              Scholar: <span className="font-semibold text-amber-800">{newBookingAlert.pandit}</span>
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px] uppercase border border-emerald-200">
                ₹{newBookingAlert.amount}
              </span>
              <span className="text-[10px] text-stone-400">At {newBookingAlert.time}</span>
              <Link
                href="/admin/calendar"
                onClick={() => setNewBookingAlert(null)}
                className="ml-auto text-emerald-700 hover:underline font-bold text-[11px]"
              >
                View in Calendar →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Live Customer App Login Slide-in Popup Alert */}
      {loginAlert && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-white border-2 border-amber-500 rounded-2xl p-4 shadow-2xl flex items-start gap-3 animate-fade-in">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-amber-600" />
          </div>
          <div className="flex-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-stone-900 text-sm">🔔 Customer Logged In App!</span>
              <button
                onClick={() => setLoginAlert(null)}
                className="text-stone-400 hover:text-stone-700 p-0.5 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-semibold text-stone-800 mt-1">{loginAlert.name}</p>
            <p className="text-stone-500 font-mono text-[11px]">{loginAlert.contact}</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px] uppercase border border-emerald-200">
                Via {loginAlert.method}
              </span>
              <span className="text-[10px] text-stone-400">At {loginAlert.time}</span>
              <Link
                href="/admin/customers"
                onClick={() => setLoginAlert(null)}
                className="ml-auto text-amber-700 hover:underline font-bold text-[11px]"
              >
                View Profile & Orders →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Live Booking Cancelled Slide-in Popup Alert */}
      {cancellationAlert && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-white border-2 border-rose-500 rounded-2xl p-4 shadow-2xl flex items-start gap-3 animate-fade-in">
          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
            <XCircle className="w-5 h-5 text-rose-600" />
          </div>
          <div className="flex-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-rose-900 text-sm">🚨 Booking Cancelled!</span>
              <button
                onClick={() => setCancellationAlert(null)}
                className="text-stone-400 hover:text-stone-700 p-0.5 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-bold text-stone-900 mt-1">
              Booking #{cancellationAlert.bookingNumber}
            </p>
            <p className="text-stone-700 text-xs font-semibold">{cancellationAlert.puja}</p>
            <p className="text-stone-500 text-[11px]">
              Devotee: <span className="font-medium text-stone-800">{cancellationAlert.customer}</span>
            </p>
            <p className="text-stone-500 italic text-[11px] mt-0.5">&quot;{cancellationAlert.reason}&quot;</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[10px] uppercase border border-rose-200">
                Status: CANCELLED
              </span>
              <span className="text-[10px] text-stone-400">At {cancellationAlert.time}</span>
              <Link
                href="/admin/bookings"
                onClick={() => setCancellationAlert(null)}
                className="ml-auto text-rose-700 hover:underline font-bold text-[11px]"
              >
                View Operations →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Live Customer Review Submitted Slide-in Popup Alert */}
      {newReviewAlert && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-white border-2 border-amber-400 rounded-2xl p-4 shadow-2xl flex items-start gap-3 animate-fade-in">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Star className="w-5 h-5 text-amber-600 fill-amber-500" />
          </div>
          <div className="flex-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-stone-900 text-sm">⭐ New Devotee Review!</span>
              <button
                onClick={() => setNewReviewAlert(null)}
                className="text-stone-400 hover:text-stone-700 p-0.5 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-semibold text-stone-800 mt-1">{newReviewAlert.name}</p>
            <div className="flex items-center gap-1 my-0.5">
              {[...Array(newReviewAlert.rating)].map((_, i) => (
                <Star key={i} className="w-3 h-3 fill-amber-500 text-amber-500" />
              ))}
            </div>
            <p className="text-stone-600 italic text-[11px]">&quot;{newReviewAlert.comment}&quot;</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[10px] text-stone-400">At {newReviewAlert.time}</span>
              <Link
                href="/admin/reviews"
                onClick={() => setNewReviewAlert(null)}
                className="ml-auto text-amber-700 hover:underline font-bold text-[11px]"
              >
                Moderate Reviews →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
