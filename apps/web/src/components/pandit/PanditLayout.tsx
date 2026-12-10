'use client';

import { ReactNode, useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import DevSutraLogo from '@/components/ui/DevSutraLogo';
import {
  FileBarChart,
  ShieldCheck,
  UserCheck,
  Calendar,
  CalendarDays,
  Sparkles,
  MessageSquare,
  Star,
  Bell,
  LifeBuoy,
  Settings,
  LogOut,
  Lock,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Database,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink,
} from 'lucide-react';
import { clearClientSession, getClientToken, getSavedUserProfile } from '@/lib/auth';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

export interface PanditLayoutProps {
  children: ReactNode;
  activeModule?: string;
  onSelectModule?: (id: string) => void;
}

export function getPanditAuthToken(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('pandit_token') || getClientToken() || '';
}

export default function PanditLayout({ children, activeModule, onSelectModule }: PanditLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState(false);
  const [panditProfile, setPanditProfile] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState<any[]>([]);
  const [notificationDropdownOpen, setNotificationDropdownOpen] = useState(false);

  const navSections = [
    {
      title: 'OVERVIEW',
      items: [{ id: 'dashboard', name: 'Dashboard', href: '/pandit/dashboard', icon: FileBarChart }],
    },
    {
      title: 'MANAGEMENT',
      items: [
        { id: 'pandits', name: 'Pandit Management', href: '/pandit/pandits', icon: ShieldCheck, badge: true },
        { id: 'profile', name: 'My Profile', href: '/pandit/dashboard?tab=profile', icon: UserCheck },
        { id: 'bookings', name: 'Assigned Bookings', href: '/pandit/dashboard?tab=bookings', icon: Calendar },
        { id: 'calendar', name: 'Booking Calendar', href: '/pandit/dashboard?tab=calendar', icon: CalendarDays },
      ],
    },
    {
      title: 'ENGAGEMENT',
      items: [
        { id: 'posts', name: 'My Posts', href: '/pandit/dashboard?tab=posts', icon: Sparkles },
        { id: 'communication', name: 'Customer Communication', href: '/pandit/dashboard?tab=communication', icon: MessageSquare },
        { id: 'reviews', name: 'Reviews & Ratings', href: '/pandit/dashboard?tab=reviews', icon: Star },
        { id: 'notifications', name: 'Notifications', href: '/pandit/dashboard?tab=notifications', icon: Bell, unread: true },
      ],
    },
    {
      title: 'SYSTEM',
      items: [
        { id: 'support', name: 'Help & Support', href: '/pandit/dashboard?tab=support', icon: LifeBuoy },
        { id: 'settings', name: 'Settings', href: '/pandit/dashboard?tab=settings', icon: Settings },
      ],
    },
  ];

  const loadLayoutState = useCallback(async () => {
    const token = getPanditAuthToken();
    const saved = getSavedUserProfile();
    if (!token) {
      router.push('/pandit/login');
      return;
    }
    if (saved && saved.role && !['PANDIT', 'ADMIN'].includes(saved.role)) {
      router.push('/pandit/login');
      return;
    }

    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [ovRes, ntRes] = await Promise.all([
        fetch(`${API_BASE_URL}/pandit-dashboard/overview?_t=${Date.now()}`, { headers }),
        fetch(`${API_BASE_URL}/pandit-dashboard/notifications?_t=${Date.now()}`, { headers }),
      ]);

      if (ovRes.status === 401 || ovRes.status === 403) {
        router.push('/pandit/login');
        return;
      }

      if (ovRes.ok) {
        const ovRaw = await ovRes.json();
        const ov = ovRaw?.data ?? ovRaw;
        setPanditProfile(ov?.pandit || null);
      }

      if (ntRes.ok) {
        const ntRaw = await ntRes.json();
        const nt = ntRaw?.data ?? ntRaw;
        setUnreadCount(Number(nt?.unreadCount ?? 0));
        setRecentNotifications(Array.isArray(nt?.items) ? nt.items.slice(0, 8) : []);
      }

      setAuthorized(true);
    } catch {
      setAuthorized(true);
    }
  }, [router]);

  useEffect(() => {
    loadLayoutState();
    const interval = setInterval(loadLayoutState, 6000);
    return () => clearInterval(interval);
  }, [loadLayoutState]);

  const handleMarkNotificationRead = async (id: string) => {
    const token = getPanditAuthToken();
    if (!token) return;
    setRecentNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    await fetch(`${API_BASE_URL}/pandit-dashboard/notifications/${id}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
  };

  const handleMarkAllRead = async () => {
    const token = getPanditAuthToken();
    if (!token) return;
    setRecentNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    await fetch(`${API_BASE_URL}/pandit-dashboard/notifications/read-all`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
  };

  const handleSignOut = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('pandit_token');
      localStorage.removeItem('pandit_user');
    }
    clearClientSession();
    router.push('/pandit/login');
  };

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4 text-stone-700 font-sans">
        <div className="text-center space-y-3 bg-white p-8 rounded-2xl border border-stone-200 shadow-sm max-w-sm w-full">
          <Lock className="w-8 h-8 text-amber-600 animate-bounce mx-auto" />
          <h2 className="font-bold text-stone-900 text-sm">DevSutra Pandit Portal</h2>
          <p className="text-xs text-stone-500">Verifying Pandit Portal Session...</p>
        </div>
      </div>
    );
  }

  const allNavItems = navSections.flatMap((s) => s.items);
  const matchedSearchItems = globalSearch.trim()
    ? allNavItems.filter((item) => item.name.toLowerCase().includes(globalSearch.trim().toLowerCase()))
    : [];

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-slate-800 flex font-sans">
      {/* Dark Teal Enterprise Sidebar (Matching AdminLayout) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-[#0F2F2F] text-teal-50 border-r border-teal-900/60 transition-all duration-200 ease-in-out md:sticky md:top-0 md:h-screen shrink-0 ${
          sidebarCollapsed ? 'md:w-20' : 'md:w-64'
        } w-64 ${mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'}`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-teal-800/60 shrink-0">
          <Link href="/pandit/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center shrink-0">
              <DevSutraLogo variant="icon" size="sm" showTagline={false} />
            </div>
            {!sidebarCollapsed && (
              <div className="truncate">
                <h1 className="font-bold text-base text-white tracking-tight leading-none">DevSutra</h1>
                <span className="text-[10px] text-amber-300 font-semibold tracking-wider uppercase block mt-1">
                  Pandit Console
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

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-thin">
          {navSections.map((section) => (
            <div key={section.title} className="space-y-1">
              {!sidebarCollapsed && (
                <div className="text-[10px] font-bold uppercase tracking-widest text-teal-300/70 px-3 py-1">
                  {section.title}
                </div>
              )}
              <div className="space-y-0.5">
                {section.items.map((item: any) => {
                  const Icon = item.icon;
                  const isPanditMgmtRoute = item.id === 'pandits' && pathname?.startsWith('/pandit/pandits');
                  const isActive =
                    isPanditMgmtRoute ||
                    (activeModule ? activeModule === item.id && !pathname?.startsWith('/pandit/pandits') : pathname === item.href);

                  const handleClick = (e: React.MouseEvent) => {
                    setMobileMenuOpen(false);
                    if (item.id !== 'pandits' && onSelectModule && pathname?.startsWith('/pandit/dashboard')) {
                      e.preventDefault();
                      onSelectModule(item.id);
                    }
                  };

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={handleClick}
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
                            isActive ? 'text-amber-300' : 'text-teal-300/70 group-hover:text-teal-200'
                          }`}
                        />
                        {!sidebarCollapsed && <span className="truncate">{item.name}</span>}
                      </div>
                      {!sidebarCollapsed && item.unread && unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white font-extrabold text-[10px]">
                          {unreadCount}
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
            <span>DevSutra Pandit v2.0</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="API Online" />
          </div>
        )}
      </aside>

      {/* Main Shell */}
      <div className="flex-1 flex flex-col min-w-0">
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
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>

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
                placeholder="Search Pandit Management, bookings, calendar..."
                className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 transition text-slate-800 placeholder:text-slate-400"
              />
              {searchFocused && matchedSearchItems.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden divide-y divide-slate-100">
                  {matchedSearchItems.slice(0, 6).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onMouseDown={() => {
                          router.push(item.href);
                          setGlobalSearch('');
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-xs hover:bg-amber-50 flex items-center justify-between text-slate-700 cursor-pointer"
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <Icon className="w-3.5 h-3.5 text-amber-600" />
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
                aria-label="View notifications"
              >
                <Bell className="w-4 h-4 text-slate-600" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white font-extrabold text-[9px] flex items-center justify-center shadow-xs">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notificationDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden text-xs text-slate-800">
                  <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-amber-700" />
                      <span className="font-bold text-slate-900 text-sm">Personal Notifications</span>
                      {unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                          {unreadCount} New
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-[11px] text-amber-700 hover:text-amber-900 font-bold hover:underline cursor-pointer"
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
                      </div>
                    ) : (
                      recentNotifications.map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => {
                            if (!notif.isRead) handleMarkNotificationRead(notif.id);
                            setNotificationDropdownOpen(false);
                            router.push('/pandit/dashboard?tab=notifications');
                          }}
                          className={`p-3 hover:bg-slate-50 transition cursor-pointer flex items-start gap-3 ${
                            !notif.isRead ? 'bg-amber-50/40' : ''
                          }`}
                        >
                          <div
                            className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-amber-600"
                            style={{ opacity: notif.isRead ? 0 : 1 }}
                          />
                          <div className="flex-1 space-y-0.5">
                            <p className="font-bold text-slate-900 text-xs leading-snug">{notif.title}</p>
                            <p className="text-slate-600 text-[11px] leading-relaxed">{notif.message}</p>
                            <span className="text-[10px] text-slate-400 block pt-0.5">
                              {new Date(notif.createdAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-[#0F2F2F] text-white font-bold text-xs flex items-center justify-center">
                  {(panditProfile?.fullName?.[0] || 'P').toUpperCase()}
                </div>
                <div className="text-left hidden sm:block">
                  <span className="font-bold text-slate-900 text-xs block leading-tight">
                    {panditProfile?.fullName || 'Verified Pandit'}
                  </span>
                  <span className="text-[10px] text-amber-700 font-semibold block leading-tight">
                    {panditProfile?.canManagePandits ? 'Pandit Manager' : panditProfile?.verificationStatus || 'PANDIT'}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden py-1.5 text-xs">
                  <Link
                    href="/pandit/dashboard?tab=profile"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-50 font-medium"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-slate-500" />
                    My Profile
                  </Link>
                  <Link
                    href="/pandit/pandits"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-50 font-medium"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                    Pandit Management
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

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
