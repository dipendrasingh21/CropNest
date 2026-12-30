import { useEffect, useState } from "react";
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
  Receipt,
  Settings2,
  Sun,
  Tags,
  Truck,
  UsersRound,
  Warehouse,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import type { PublicUserDto } from "@scs/shared-types";
import { logoutAdmin } from "@/api/client";
import { clearStoredSession, readStoredSession } from "@/utils/session";

interface NavigationItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const navigationItems: NavigationItem[] = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/users", label: "Users", icon: UsersRound },
  { to: "/admin/facilities", label: "Facilities", icon: Warehouse },
  { to: "/admin/disputes", label: "Disputes", icon: AlertTriangle },
  { to: "/admin/orders", label: "Orders", icon: ClipboardList },
  { to: "/admin/payments", label: "Payments", icon: CreditCard },
  { to: "/admin/fpo-payouts", label: "FPO Payouts", icon: Receipt },
  { to: "/admin/transport", label: "Transport", icon: Truck },
  { to: "/admin/iot", label: "IoT Sensors", icon: Radio },
  { to: "/admin/market-prices", label: "Market Prices", icon: Tags },
  { to: "/admin/notifications", label: "Notifications", icon: Bell },
  { to: "/admin/analytics", label: "Analytics", icon: ChartNoAxesCombined },
  { to: "/admin/audit-logs", label: "Audit Logs", icon: Activity },
  { to: "/admin/settings", label: "Settings", icon: Settings2 },
];

interface CropNestLayoutProps {
  user: PublicUserDto | null;
  onLogout: () => void;
}

function readInitialTheme(): boolean {
  return window.localStorage.getItem("cropnest-theme") === "dark";
}

export function CropNestLayout({ user, onLogout }: CropNestLayoutProps) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(readInitialTheme);
  const location = useLocation();
  const navigate = useNavigate();
  const session = readStoredSession();

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    document.documentElement.style.colorScheme = darkMode ? "dark" : "light";
    window.localStorage.setItem("cropnest-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const currentItem = navigationItems.find((item) => location.pathname.startsWith(item.to));
  const pageTitle = currentItem?.label ?? "Dashboard";
  const displayName = user?.name ?? "Ritik Singh";
  const displayRole = user?.role === "SUPER_ADMIN" ? "Super Admin" : "Admin";
  const avatar = displayName.trim().charAt(0).toUpperCase() || "R";

  const handleLogout = () => {
    const refreshToken = readStoredSession()?.refreshToken;
    clearStoredSession();
    onLogout();
    navigate("/login");
    if (refreshToken) void logoutAdmin(refreshToken).catch(() => undefined);
  };

  const renderNavigation = () => (
    <nav
      aria-label="Admin navigation"
      className="sidebar-nav-scroll flex min-h-0 flex-1 flex-col gap-1.5 py-3"
    >
      {navigationItems.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/admin/dashboard"}
          title={isSidebarCollapsed ? label : undefined}
          aria-label={isSidebarCollapsed ? label : undefined}
          className={({ isActive }) =>
            [
              "sidebar-nav-link group relative flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive ? "sidebar-nav-link--active" : "",
              isSidebarCollapsed ? "sidebar-nav-link--collapsed justify-center px-0" : "",
            ].join(" ")
          }
        >
          <Icon className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span className={isSidebarCollapsed ? "sr-only" : "truncate"}>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  const signOutButton = () => (
    <button
      type="button"
      onClick={handleLogout}
      aria-label="Sign Out"
      title={isSidebarCollapsed ? "Sign Out" : undefined}
      className={`sidebar-signout flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${isSidebarCollapsed ? "sidebar-signout--collapsed flex-col gap-1 px-1" : ""}`}
    >
      <LogOut className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span className={isSidebarCollapsed ? "sidebar-signout-label--collapsed" : ""}>Sign Out</span>
    </button>
  );

  return (
    <div className="admin-shell flex h-screen min-w-0 text-[var(--text-primary)] transition-colors duration-300">
      <aside
        aria-label="Sidebar navigation"
        id="admin-sidebar"
        className={`admin-sidebar sticky top-0 z-30 hidden h-screen shrink-0 flex-col px-3 py-5 transition-[width] duration-300 ease-in-out md:flex ${isSidebarCollapsed ? "admin-sidebar--collapsed w-20" : "w-[260px]"}`}
      >
        <button
          type="button"
          className="sidebar-brand-lockup"
          onClick={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
          aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <img src="/images/cropnext-logo.jpeg" alt="" />
          <span className={isSidebarCollapsed ? "sr-only" : ""}>CropNext</span>
        </button>
        {renderNavigation()}
        <div className="sidebar-signout-wrap">{signOutButton()}</div>
      </aside>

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
              className="admin-sidebar fixed inset-y-0 left-0 z-50 flex w-[min(300px,85vw)] flex-col px-3 py-5 shadow-2xl md:hidden"
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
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
              <div className="sidebar-signout-wrap">{signOutButton()}</div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="admin-main flex min-h-screen min-w-0 flex-1 flex-col transition-colors duration-300">
        <header className="admin-topbar sticky top-0 z-20 flex min-h-[72px] items-center justify-between gap-4 border-b px-5 backdrop-blur-md md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="admin-icon-button grid h-10 w-10 shrink-0 place-items-center rounded-lg transition-colors md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-xl font-bold text-[#1F2937] md:text-2xl dark:text-[#E5EEE8]">
              {pageTitle}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-3 md:gap-4">
            <button
              type="button"
              onClick={() => navigate("/admin/notifications")}
              aria-label="Notifications"
              title="Notifications"
              className="admin-icon-button relative grid h-11 w-11 place-items-center rounded-lg border shadow-sm transition-colors focus-visible:outline focus-visible:outline-2"
            >
              <Bell className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((value) => !value)}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="admin-icon-button grid h-11 w-11 place-items-center rounded-lg border shadow-sm transition-colors focus-visible:outline focus-visible:outline-2"
            >
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <div className="admin-user-pill flex items-center gap-3 rounded-xl border px-3 py-2 shadow-sm md:px-4">
              <span
                className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-sm font-bold text-white shadow-md"
                aria-hidden="true"
              >
                {avatar}
              </span>
              <div className="hidden min-w-0 sm:block">
                <div className="max-w-40 truncate text-sm font-semibold leading-5">
                  {displayName}
                </div>
                <div className="admin-user-role text-xs font-medium">{displayRole}</div>
              </div>
            </div>
          </div>
        </header>

        <main className="admin-content min-w-0 flex-1 overflow-x-hidden p-5 sm:p-6 md:p-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="mx-auto w-full max-w-[1600px]"
            >
              <Outlet context={{ session, user }} />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
