import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  ChartNoAxesCombined,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Radio,
  Settings2,
  Sun,
  Tags,
  Truck,
  UsersRound,
  Warehouse,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import type { PublicUserDto } from '@scs/shared-types';
import { logoutAdmin } from '@/api/client';
import { clearStoredSession, readStoredSession } from '@/utils/session';

interface NavigationItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const navigationItems: NavigationItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: UsersRound },
  { to: '/admin/facilities', label: 'Facilities', icon: Warehouse },
  { to: '/admin/disputes', label: 'Disputes', icon: AlertTriangle },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/transport', label: 'Transport', icon: Truck },
  { to: '/admin/iot', label: 'IoT Sensors', icon: Radio },
  { to: '/admin/market-prices', label: 'Market Prices', icon: Tags },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/analytics', label: 'Analytics', icon: ChartNoAxesCombined },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: Activity },
  { to: '/admin/settings', label: 'Settings', icon: Settings2 },
];

interface CropNestDashboardLayoutProps {
  user: PublicUserDto | null;
  onLogout: () => void;
}

function readInitialTheme(): boolean {
  return window.localStorage.getItem('cropnest-theme') === 'dark';
}

export const CropNestDashboardLayout: React.FC<CropNestDashboardLayoutProps> = ({
  user,
  onLogout,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(readInitialTheme);
  const location = useLocation();
  const navigate = useNavigate();
  const session = readStoredSession();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.documentElement.style.colorScheme = darkMode ? 'dark' : 'light';
    window.localStorage.setItem('cropnest-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const currentItem = navigationItems.find((item) =>
    location.pathname.startsWith(item.to)
  );
  const pageTitle = currentItem?.label ?? 'Dashboard';
  const displayName = user?.name ?? 'Ritik Singh';
  const displayRole = user?.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin';
  const avatar = displayName.trim().charAt(0).toUpperCase() || 'R';

  const handleLogout = () => {
    const refreshToken = readStoredSession()?.refreshToken;
    clearStoredSession();
    onLogout();
    navigate('/login');
    if (refreshToken) void logoutAdmin(refreshToken).catch(() => undefined);
  };

  const renderNavigation = () => (
    <nav
      aria-label="Admin navigation"
      className="sidebar-nav-scroll flex min-h-0 flex-1 flex-col gap-1 py-3"
    >
      {navigationItems.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/admin/dashboard'}
          className={({ isActive }) => [
            'sidebar-nav-link group relative flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            isActive ? 'sidebar-nav-link--active' : '',
          ].join(' ')}
        >
          <Icon className="h-5 w-5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
          <span className="truncate">{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  const signOutButton = () => (
    <button
      type="button"
      onClick={handleLogout}
      aria-label="Sign Out"
      className="sidebar-signout flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <LogOut className="h-5 w-5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
      <span>Sign Out</span>
    </button>
  );

  return (
    <div
      className="flex min-h-screen bg-[#F9F8F3] text-[#16423C] transition-colors duration-300 dark:bg-[#0B1311] dark:text-[#F9FAFB]"
      style={{
        backgroundImage: darkMode
          ? 'none'
          : "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%2316423C' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
      }}
    >
      {/* Desktop Sidebar */}
      <aside
        aria-label="Sidebar navigation"
        className="admin-sidebar relative z-30 hidden h-screen w-[260px] shrink-0 flex-col px-3 py-4 transition-colors md:flex"
      >
        <div className="sidebar-brand-lockup">
          <img src="/images/cropnext-logo.jpeg" alt="" />
          <span>CropNext</span>
        </div>
        {renderNavigation()}
        <div className="sidebar-signout-wrap">
          {signOutButton()}
        </div>
      </aside>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close navigation menu"
              className="fixed inset-0 z-40 bg-black/50 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              aria-label="Mobile sidebar navigation"
              className="admin-sidebar fixed inset-y-0 left-0 z-50 flex w-[min(300px,85vw)] flex-col px-3 py-4 shadow-2xl md:hidden"
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
            >
              <div className="sidebar-mobile-heading">
                <div className="sidebar-brand-lockup">
                  <img src="/images/cropnext-logo.jpeg" alt="" />
                  <span>CropNext</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="sidebar-mobile-close rounded-lg p-2 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNavigation()}
              <div className="sidebar-signout-wrap">
                {signOutButton()}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 flex min-h-[68px] items-center justify-between gap-4 border-b border-[#D8E4DA] bg-white/90 dark:bg-[#1A2A25]/95 px-4 backdrop-blur-sm md:px-7 dark:border-[#223D35]">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-[#16423C] transition hover:bg-[#F9F8F3] dark:text-[#F9FAFB] dark:hover:bg-[#1A3A32]/50"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-lg font-semibold text-[#16423C] md:text-xl dark:text-[#F9FAFB]">
              {pageTitle}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2 md:gap-4">
            {/* Theme Switcher */}
            <button
              type="button"
              onClick={() => setDarkMode((value) => !value)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="grid h-10 w-10 place-items-center rounded-lg border border-[#D8E4DA] text-[#16423C] transition hover:bg-[#F9F8F3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#10B981] dark:border-[#223D35] dark:text-[#10B981] dark:hover:bg-[#1A3A32]/50"
            >
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {/* User Badge */}
            <div className="flex items-center gap-2 rounded-xl border border-[#D8E4DA] bg-[#F9F8F3] px-2 py-1.5 md:gap-3 md:px-3 dark:border-[#223D35] dark:bg-[#1A2A25]">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#16423C] to-[#10B981] text-sm font-bold text-white shadow-md">
                {avatar}
              </span>
              <div className="hidden min-w-0 sm:block">
                <div className="max-w-40 truncate text-sm font-semibold leading-5 text-[#16423C] dark:text-[#F9FAFB]">
                  {displayName}
                </div>
                <div className="text-xs text-[#61736A] dark:text-[#A7F3D0]">
                  {displayRole}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Content Body */}
        <main className="min-w-0 flex-1 overflow-x-hidden bg-[#F9F8F3] p-4 sm:p-6 md:p-7 dark:bg-[#0B1311]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="mx-auto w-full max-w-[1600px]"
            >
              <Outlet context={{ session, user }} />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

export default CropNestDashboardLayout;
