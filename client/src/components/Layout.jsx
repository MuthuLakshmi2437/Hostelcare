import { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  Bell,
  KeyRound,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  ChevronDown,
  ShieldAlert,
  UserCheck,
  CheckSquare,
  RotateCcw,
  FolderCog,
  BarChart3,
  Star,
  Clock,
  Users,
} from 'lucide-react';
import Logo from './Logo';
import { BRAND } from '../config/brand';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../api/axios';

const NAV_ITEMS = {
  student: [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/raise', label: 'Raise Complaint', icon: PlusCircle },
    { to: '/student/complaints', label: 'My Complaints', icon: ClipboardList },
    { to: '/student/notifications', label: 'Notifications', icon: Bell },
    { to: '/student/change-password', label: 'Change Password', icon: KeyRound },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/complaints', label: 'All Complaints', icon: ClipboardList },
    { to: '/admin/pending', label: 'Pending Queue', icon: Clock },
    { to: '/admin/security', label: 'Security Queue', icon: ShieldAlert },
    { to: '/admin/vendor-approvals', label: 'Vendor Approvals', icon: UserCheck },
    { to: '/admin/verification', label: 'Work Verification', icon: CheckSquare },
    { to: '/admin/reopened', label: 'Reopened Queue', icon: RotateCcw },
    { to: '/admin/manage', label: 'Categories & Staff', icon: FolderCog },
    { to: '/admin/students', label: 'Students', icon: Users },
    { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
    { to: '/admin/feedback', label: 'Feedback', icon: Star },
    { to: '/admin/notifications', label: 'Notifications', icon: Bell },
    { to: '/admin/change-password', label: 'Change Password', icon: KeyRound },
  ],
  staff: [
    { to: '/staff', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/staff/complaints', label: 'My Assigned', icon: ClipboardList },
    { to: '/staff/notifications', label: 'Notifications', icon: Bell },
    { to: '/staff/change-password', label: 'Change Password', icon: KeyRound },
  ],
};

export default function Layout({ title, breadcrumbs = [], children }) {
  const { user, logout } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const navItems = NAV_ITEMS[user?.role] || [];

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications.slice(0, 6));
      setUnreadCount(res.data.unreadCount);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [location.pathname]);

  useEffect(() => {
    setSidebarOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout(false);
    navigate('/login');
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'HC';

  return (
    <div className={`${dark ? 'dark' : ''} min-h-screen flex dashboard-bg text-[var(--text-body)]`}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        style={{ background: 'var(--sidebar-bg)' }}
        className={`fixed inset-y-0 left-0 z-50 w-64 text-white flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top brand */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Logo size={36} />
            <div>
              <div className="text-base font-bold tracking-tight text-white leading-tight">
                {BRAND.appName}
              </div>
              <div className="text-[11px] text-slate-300 leading-tight mt-0.5">
                {BRAND.hostelName}
              </div>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-300 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-indigo-600/90 text-white shadow-md border-l-4 border-teal-400'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User mini-card + logout */}
        <div className="p-3 border-t border-white/10">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/5">
            <div className="w-9 h-9 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
              <p className="text-[11px] text-slate-300 truncate">
                {user?.designation || user?.role}
              </p>
            </div>
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-[var(--bg-surface)]/85 backdrop-blur-md border-b border-[var(--border)] px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-[var(--border)] text-[var(--text-strong)] hover:bg-[var(--bg-subtle)]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg font-bold text-[var(--text-strong)] truncate">{title}</h1>
                {breadcrumbs.length > 0 && (
                  <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    {breadcrumbs.map((b, idx) => (
                      <span key={idx} className="flex items-center gap-1.5">
                        {idx > 0 && <span>/</span>}
                        {b.to ? (
                          <button
                            onClick={() => navigate(b.to)}
                            className="hover:text-[var(--primary-600)]"
                          >
                            {b.label}
                          </button>
                        ) : (
                          <span>{b.label}</span>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <span className="hidden md:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[var(--bg-subtle)] text-[var(--primary-600)] border border-[var(--border)]">
                {BRAND.hostelName}
              </span>

              {/* Theme toggle */}
              <button
                onClick={toggleTheme}
                title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="p-2 rounded-xl border border-[var(--border)] text-[var(--text-strong)] hover:bg-[var(--bg-subtle)] transition"
              >
                {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Notifications */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => setNotifOpen(!notifOpen)}
                  className="relative p-2 rounded-xl border border-[var(--border)] text-[var(--text-strong)] hover:bg-[var(--bg-subtle)] transition"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl surface-card p-3 z-50 animate-scale-in">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border)]">
                      <span className="text-sm font-bold text-[var(--text-strong)]">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={async () => {
                            await api.patch('/notifications/read-all');
                            fetchNotifications();
                          }}
                          className="text-xs font-semibold text-[var(--primary-600)] hover:underline"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)] py-4 text-center">No notifications</p>
                    ) : (
                      <div className="space-y-1.5 max-h-64 overflow-y-auto">
                        {notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={async () => {
                              if (!n.is_read) {
                                await api.patch(`/notifications/${n.id}/read`).catch(() => {});
                              }
                              setNotifOpen(false);
                              fetchNotifications();
                              if (n.complaint_id) {
                                navigate(`/${user.role}/complaints/${n.complaint_id}`);
                              }
                            }}
                            className={`p-2.5 rounded-xl text-xs cursor-pointer transition hover:bg-[var(--bg-subtle)]/80 flex items-start gap-2 ${
                              n.is_read
                                ? 'text-[var(--text-muted)]'
                                : 'bg-[var(--bg-subtle)] text-[var(--text-strong)] font-semibold'
                            }`}
                          >
                            {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-600 mt-1 shrink-0" />}
                            <div className="flex-1 min-w-0">
                              <p className="leading-snug">{n.message}</p>
                              <p className="text-[10px] text-[var(--text-muted)] mt-1">
                                {new Date(n.created_at.replace(' ', 'T') + 'Z').toLocaleString()}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="pt-2 mt-2 border-t border-[var(--border)] text-center">
                      <button
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(`/${user.role}/notifications`);
                        }}
                        className="text-xs font-semibold text-[var(--primary-600)] hover:underline"
                      >
                        View all notifications
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Profile dropdown */}
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-[var(--border)] hover:bg-[var(--bg-subtle)] transition"
                >
                  <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                    {initials}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-[var(--text-strong)] max-w-[120px] truncate">
                    {user?.name}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl surface-card p-2 z-50 animate-scale-in">
                    <div className="px-3 py-2 border-b border-[var(--border)] mb-1">
                      <p className="text-sm font-bold text-[var(--text-strong)] truncate">{user?.name}</p>
                      <p className="text-xs text-[var(--text-muted)] truncate">
                        {user?.designation || user?.role}
                      </p>
                    </div>
                    <button
                      onClick={() => navigate(`/${user.role}/change-password`)}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-body)] hover:bg-[var(--bg-subtle)]"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Change Password
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto animate-fade-up">
          {children}
        </main>

        {/* Footer */}
        <footer className="px-6 py-4 text-center text-xs text-[var(--text-muted)] border-t border-[var(--border)] no-print">
          {BRAND.footerText}
        </footer>
      </div>
    </div>
  );
}
