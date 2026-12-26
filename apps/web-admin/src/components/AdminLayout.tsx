import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import type { PublicUserDto } from "@scs/shared-types";
import { logoutAdmin } from "@/api/client";
import { clearStoredSession, readStoredSession } from "@/utils/session";

const navigationItems = [
  { to: "/admin/dashboard", label: "Dashboard", icon: "▣" },
  { to: "/admin/users", label: "Users", icon: "👥" },
  { to: "/admin/facilities", label: "Facilities", icon: "🏭" },
  { to: "/admin/disputes", label: "Disputes", icon: "⚠️" },
  { to: "/admin/orders", label: "Orders", icon: "🧾" },
  { to: "/admin/payments", label: "Payments", icon: "💳" },
  { to: "/admin/transport", label: "Transport", icon: "🚚" },
  { to: "/admin/iot", label: "IoT", icon: "📡" },
  { to: "/admin/market-prices", label: "Market Prices", icon: "📈" },
  { to: "/admin/notifications", label: "Notifications", icon: "🔔" },
  { to: "/admin/analytics", label: "Analytics", icon: "📊" },
  { to: "/admin/audit-logs", label: "Audit Logs", icon: "📜" },
  { to: "/admin/settings", label: "Settings", icon: "⚙️" },
] as const;

interface AdminLayoutProps {
  user: PublicUserDto | null;
  onLogout: () => void;
}

export function AdminLayout({ user, onLogout }: AdminLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const session = readStoredSession();

  const handleLogout = () => {
    const refreshToken = readStoredSession()?.refreshToken;
    clearStoredSession();
    onLogout();
    navigate("/login");
    if (refreshToken) {
      void logoutAdmin(refreshToken).catch(() => undefined);
    }
  };

  const title =
    navigationItems.find((item) => location.pathname.startsWith(item.to))?.label ?? "Dashboard";

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Sidebar navigation">
        <div className="sidebar-header">
          <div className="sidebar-brand">C</div>
          <div>
            <div className="sidebar-title">CropNest</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Admin navigation">
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div style={{ marginTop: "auto" }}>
          <button
            type="button"
            className="ghost-button"
            onClick={handleLogout}
            style={{ width: "100%" }}
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="layout-main">
        <header className="topbar">
          <h1 className="page-title">{title}</h1>

          <div className="topbar-actions">
            {user ? (
              <div className="user-pill" aria-label={`Signed in as ${user.name}`}>
                <span className="avatar" aria-hidden="true">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span>{user.name}</span>
              </div>
            ) : null}
            <button type="button" className="secondary-button" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        </header>

        <div className="content-area">
          <Outlet context={{ session, user }} />
        </div>
      </main>
    </div>
  );
}
