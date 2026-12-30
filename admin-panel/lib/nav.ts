import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Building2,
  CalendarCheck2,
  ChartColumnBig,
  CircleHelp,
  ClipboardList,
  Gauge,
  LayoutDashboard,
  Package,
  Route,
  Scale,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingBasket,
  Sprout,
  TrendingUp,
  Truck,
  Wallet,
  Warehouse,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  badgeKey?: "notifications" | "verification";
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Main menu",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard },
      { label: "Overview", href: "/overview", icon: Gauge },
    ],
  },
  {
    label: "Network",
    items: [
      { label: "Farmers", href: "/farmers", icon: Sprout },
      { label: "Buyers", href: "/buyers", icon: ShoppingBasket },
      { label: "Storage Owners", href: "/storage-owners", icon: Warehouse },
      { label: "Transporters", href: "/transporters", icon: Truck },
      { label: "FPO Management", href: "/fpos", icon: Building2 },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Produce Lots", href: "/produce-lots", icon: Package },
      { label: "Storage Bookings", href: "/bookings", icon: CalendarCheck2 },
      { label: "Orders", href: "/orders", icon: ClipboardList },
      { label: "Transport Management", href: "/transport", icon: Route },
    ],
  },
  {
    label: "Trust & finance",
    items: [
      {
        label: "Verification Center",
        href: "/verification",
        icon: ShieldCheck,
        badgeKey: "verification",
      },
      { label: "Payments", href: "/payments", icon: Wallet },
      { label: "Disputes", href: "/disputes", icon: Scale },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { label: "Market Intelligence", href: "/market-intelligence", icon: TrendingUp },
      { label: "Analytics & Reports", href: "/analytics", icon: ChartColumnBig },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Notifications", href: "/notifications", icon: Bell, badgeKey: "notifications" },
      { label: "Audit Logs", href: "/audit-logs", icon: ScrollText },
      { label: "Settings", href: "/settings", icon: Settings },
      { label: "Help & Support", href: "/help", icon: CircleHelp },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

export const SEGMENT_LABELS: Record<string, string> = {
  overview: "Overview",
  farmers: "Farmers",
  buyers: "Buyers",
  "storage-owners": "Storage Owners",
  transporters: "Transporters",
  fpos: "FPO Management",
  "produce-lots": "Produce Lots",
  bookings: "Storage Bookings",
  orders: "Orders",
  transport: "Transport Management",
  verification: "Verification Center",
  payments: "Payments",
  disputes: "Disputes",
  "market-intelligence": "Market Intelligence",
  analytics: "Analytics & Reports",
  notifications: "Notifications",
  "audit-logs": "Audit Logs",
  settings: "Settings",
  help: "Help & Support",
};

export function labelForSegment(segment: string) {
  if (SEGMENT_LABELS[segment]) return SEGMENT_LABELS[segment];
  if (/^cn-/i.test(segment)) return segment.toUpperCase();
  return segment.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function activeItemForPath(pathname: string): NavItem | undefined {
  if (pathname === "/") return NAV_ITEMS[0];
  const match = NAV_ITEMS.filter((i) => i.href !== "/").find(
    (i) => pathname === i.href || pathname.startsWith(`${i.href}/`),
  );
  return match;
}
