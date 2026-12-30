/**
 * Page-to-permissions mapping
 * Each page/route is protected by specific permissions
 *
 * Rules:
 * 1. Routes must be listed here to restrict access
 * 2. Routes NOT in this map are DENIED by default (SUPER_ADMIN only)
 * 3. SUPER_ADMIN bypasses all checks
 * 4. Detail routes like /farmers/[id] match against their base path /farmers
 */

import { AdminPermission } from "./auth";

export interface PageConfig {
  path: string;
  requiredPermissions: AdminPermission[];
  label: string;
}

/**
 * All accessible pages in the admin panel
 * Pages not listed here are SUPER_ADMIN only (deny by default)
 */
export const PROTECTED_PAGES: Record<string, PageConfig> = {
  overview: {
    path: "overview",
    requiredPermissions: [],
    label: "Overview",
  },

  // Users Management
  farmers: {
    path: "farmers",
    requiredPermissions: ["USER_MANAGEMENT"],
    label: "Farmers",
  },
  buyers: {
    path: "buyers",
    requiredPermissions: ["USER_MANAGEMENT"],
    label: "Buyers",
  },
  "storage-owners": {
    path: "storage-owners",
    requiredPermissions: ["USER_MANAGEMENT"],
    label: "Storage Owners",
  },
  transporters: {
    path: "transporters",
    requiredPermissions: ["TRANSPORT_MANAGEMENT"],
    label: "Transporters",
  },
  fpos: {
    path: "fpos",
    requiredPermissions: ["USER_MANAGEMENT"],
    label: "FPOs",
  },

  // Orders & Commerce
  orders: {
    path: "orders",
    requiredPermissions: ["ORDER_HANDOFF"],
    label: "Orders",
  },
  payments: {
    path: "payments",
    requiredPermissions: ["PAYOUT_APPROVAL"],
    label: "Payments",
  },
  bookings: {
    path: "bookings",
    requiredPermissions: ["ORDER_HANDOFF"],
    label: "Bookings",
  },

  // Produce & Inventory
  "produce-lots": {
    path: "produce-lots",
    requiredPermissions: ["ORDER_HANDOFF"],
    label: "Produce Lots",
  },

  // Logistics
  transport: {
    path: "transport",
    requiredPermissions: ["TRANSPORT_MANAGEMENT"],
    label: "Transport",
  },

  // Disputes & Issues
  disputes: {
    path: "disputes",
    requiredPermissions: ["DISPUTE_MANAGEMENT"],
    label: "Disputes",
  },

  // Verification
  verification: {
    path: "verification",
    requiredPermissions: ["VERIFICATION_REVIEW"],
    label: "Verification",
  },

  // Analytics & Reporting
  analytics: {
    path: "analytics",
    requiredPermissions: ["AUDIT_LOG_VIEW"],
    label: "Analytics",
  },
  "audit-logs": {
    path: "audit-logs",
    requiredPermissions: ["AUDIT_LOG_VIEW"],
    label: "Audit Logs",
  },
  "market-intelligence": {
    path: "market-intelligence",
    requiredPermissions: ["MARKET_PRICE_SYNC"],
    label: "Market Intelligence",
  },

  // Settings
  settings: {
    path: "settings",
    requiredPermissions: ["CONFIGURATION"],
    label: "Settings",
  },
  notifications: {
    path: "notifications",
    requiredPermissions: ["CONFIGURATION"],
    label: "Notifications",
  },
  help: {
    path: "help",
    requiredPermissions: ["CONFIGURATION"],
    label: "Help",
  },
};

/**
 * Extract base path from pathname
 * Handles dynamic routes like /farmers/[id] -> farmers
 */
function extractBasePath(pathname: string): string {
  // Remove leading slash
  let path = pathname.startsWith("/") ? pathname.slice(1) : pathname;
  // Remove (panel) if present
  path = path.replace("(panel)", "").replace(/^\//, "");
  // Split and get base segment (handle /farmers/123 -> farmers)
  const segments = path.split("/").filter(Boolean);
  return segments[0] || "";
}

/**
 * Check if user can access a specific page/route
 * Deny by default: pages not in PROTECTED_PAGES only allowed for SUPER_ADMIN
 */
export function canAccessPage(
  pathname: string,
  permissions: AdminPermission[],
  isSuper: boolean,
): boolean {
  // SUPER_ADMIN can access everything
  if (isSuper) return true;

  const basePath = extractBasePath(pathname);

  // Find the page config
  const page = Object.values(PROTECTED_PAGES).find((p) => p.path === basePath);

  // Page not found in PROTECTED_PAGES = SUPER_ADMIN only (deny by default)
  if (!page) return false;

  // An empty permission list marks a page available to any authenticated user.
  if (page.requiredPermissions.length === 0) return true;

  // Check if user has any of the required permissions
  return page.requiredPermissions.some((perm) => permissions.includes(perm));
}

/**
 * Get all accessible pages for a user
 */
export function getAccessiblePages(permissions: AdminPermission[], isSuper: boolean): PageConfig[] {
  if (isSuper) {
    // SUPER_ADMIN can see all pages
    return Object.values(PROTECTED_PAGES);
  }

  // ADMIN can see only pages they have permissions for
  return Object.values(PROTECTED_PAGES).filter(
    (page) =>
      page.requiredPermissions.length === 0 ||
      page.requiredPermissions.some((perm) => permissions.includes(perm)),
  );
}
