import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Bookmark,
  Boxes,
  Building2,
  Calendar,
  CalendarDays,
  CircleDollarSign,
  ClipboardCheck,
  ClipboardList,
  Droplets,
  FileText,
  FlaskConical,
  Gavel,
  GitCompare,
  Handshake,
  History,
  Home,
  Layers,
  LayoutGrid,
  MapPinned,
  Package,
  PackageCheck,
  ReceiptText,
  Route,
  ScanLine,
  Settings,
  SlidersHorizontal,
  Sprout,
  Store,
  Thermometer,
  Tractor,
  Truck,
  User,
  Users,
  UsersRound,
  Wallet,
  Warehouse,
  Wheat,
  Wind,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { RoleKey } from "../types";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const roleNav: Record<RoleKey, NavGroup[]> = {
  farmer: [
    { label: "Overview", items: [{ to: "/farmer", label: "Dashboard", icon: Home, end: true }] },
    {
      label: "Farm & crops",
      items: [
        { to: "/farmer/farms", label: "Farm Management", icon: Tractor },
        { to: "/farmer/crops", label: "Crop Management", icon: Sprout },
        { to: "/farmer/harvests", label: "Harvest Management", icon: Wheat },
      ],
    },
    {
      label: "Produce & quality",
      items: [
        { to: "/farmer/lots", label: "My Lots", icon: Package },
        { to: "/farmer/quality/grade-preview", label: "AI Grade Preview", icon: ScanLine },
        { to: "/farmer/quality/reports", label: "Quality Reports", icon: FlaskConical },
        { to: "/farmer/quality/moisture", label: "Moisture & Weight", icon: Droplets },
      ],
    },
    {
      label: "Storage",
      items: [
        { to: "/farmer/storage", label: "Find Storage", icon: Warehouse },
        { to: "/farmer/bookings", label: "My Bookings", icon: CalendarDays },
      ],
    },
    {
      label: "Market",
      items: [
        { to: "/farmer/buyers", label: "Buyer Discovery", icon: Store },
        { to: "/farmer/bids", label: "Bids", icon: Gavel },
        { to: "/farmer/orders", label: "Orders", icon: ClipboardList },
        { to: "/farmer/transport", label: "Transport", icon: Truck },
      ],
    },
    {
      label: "Finance",
      items: [
        { to: "/farmer/payments", label: "Payments", icon: Wallet },
        { to: "/farmer/transactions", label: "Transactions", icon: ArrowLeftRight },
        { to: "/farmer/invoices", label: "Invoices", icon: ReceiptText },
      ],
    },
    {
      label: "Account",
      items: [
        { to: "/farmer/notifications", label: "Notifications", icon: Bell },
        { to: "/farmer/settings", label: "Settings", icon: Settings },
        { to: "/farmer/profile", label: "Profile", icon: User },
      ],
    },
  ],
  buyer: [
    { label: "Overview", items: [{ to: "/buyer", label: "Dashboard", icon: Home, end: true }] },
    {
      label: "Marketplace",
      items: [
        { to: "/buyer/market", label: "Marketplace", icon: LayoutGrid },
        { to: "/buyer/market/filters", label: "Advanced Filters", icon: SlidersHorizontal },
        { to: "/buyer/compare", label: "Compare Lots", icon: GitCompare },
        { to: "/buyer/saved", label: "Saved Lots", icon: Bookmark },
        { to: "/buyer/suppliers", label: "Suppliers", icon: Store },
      ],
    },
    {
      label: "Procurement",
      items: [
        { to: "/buyer/requirements", label: "My Requirements", icon: ClipboardList },
        { to: "/buyer/bids", label: "My Bids", icon: Gavel },
        { to: "/buyer/negotiations", label: "Negotiations", icon: Handshake },
      ],
    },
    {
      label: "Orders & logistics",
      items: [
        { to: "/buyer/orders", label: "Orders", icon: ClipboardCheck },
        { to: "/buyer/transport", label: "Transport", icon: Truck },
        { to: "/buyer/deliveries", label: "Deliveries", icon: PackageCheck },
      ],
    },
    {
      label: "Finance",
      items: [
        { to: "/buyer/invoices", label: "Invoices", icon: ReceiptText },
        { to: "/buyer/payments", label: "Payments", icon: Wallet },
        { to: "/buyer/transactions", label: "Transactions", icon: ArrowLeftRight },
      ],
    },
    {
      label: "Insights & account",
      items: [
        { to: "/buyer/analytics", label: "Reports & Analytics", icon: BarChart3 },
        { to: "/buyer/organization", label: "Organization", icon: Building2 },
        { to: "/buyer/notifications", label: "Notifications", icon: Bell },
        { to: "/buyer/settings", label: "Settings", icon: Settings },
        { to: "/buyer/profile", label: "Profile", icon: User },
      ],
    },
  ],
  transporter: [
    {
      label: "Overview",
      items: [{ to: "/transporter", label: "Dashboard", icon: Home, end: true }],
    },
    {
      label: "Loads & offers",
      items: [
        { to: "/transporter/loads", label: "Transport Requests", icon: Boxes },
        { to: "/transporter/offers", label: "My Transport Offers", icon: Handshake },
      ],
    },
    {
      label: "Trips",
      items: [
        { to: "/transporter/jobs", label: "Jobs", icon: Route },
        { to: "/transporter/pickups", label: "Pickup Schedule", icon: Calendar },
        { to: "/transporter/deliveries", label: "Delivery Schedule", icon: MapPinned },
        { to: "/transporter/pod", label: "Proof of Delivery", icon: ClipboardCheck },
        { to: "/transporter/history", label: "Trip History", icon: History },
      ],
    },
    {
      label: "Fleet & team",
      items: [
        { to: "/transporter/fleet", label: "Fleet", icon: Truck },
        { to: "/transporter/drivers", label: "Drivers", icon: UsersRound },
        { to: "/transporter/documents", label: "Documents", icon: FileText },
      ],
    },
    {
      label: "Finance & insights",
      items: [
        { to: "/transporter/payments", label: "Payment History", icon: Wallet },
        { to: "/transporter/reports", label: "Reports", icon: BarChart3 },
      ],
    },
    {
      label: "Account",
      items: [
        { to: "/transporter/notifications", label: "Notifications", icon: Bell },
        { to: "/transporter/settings", label: "Settings", icon: Settings },
        { to: "/transporter/profile", label: "Profile", icon: User },
      ],
    },
  ],
  storage: [
    { label: "Overview", items: [{ to: "/storage", label: "Dashboard", icon: Home, end: true }] },
    {
      label: "Facilities & capacity",
      items: [
        { to: "/storage/facilities", label: "Facilities", icon: Warehouse },
        { to: "/storage/capacity", label: "Capacity Management", icon: Layers },
        { to: "/storage/capacity/available", label: "Available Capacity", icon: Boxes },
        { to: "/storage/occupancy", label: "Occupancy Analytics", icon: BarChart3 },
        { to: "/storage/slots", label: "Slot Management", icon: LayoutGrid },
      ],
    },
    {
      label: "Bookings & inventory",
      items: [
        { to: "/storage/bookings", label: "Bookings", icon: CalendarDays },
        { to: "/storage/bookings/active", label: "Active Bookings", icon: ClipboardCheck },
        { to: "/storage/inventory", label: "Inventory", icon: Package },
        { to: "/storage/check-in", label: "Check-in Produce", icon: PackageCheck },
      ],
    },
    {
      label: "Monitoring",
      items: [
        { to: "/storage/temperature", label: "Temperature Records", icon: Thermometer },
        { to: "/storage/humidity", label: "Humidity Records", icon: Wind },
        { to: "/storage/maintenance", label: "Maintenance", icon: Wrench },
        { to: "/storage/alerts", label: "Sensor Alerts", icon: Bell },
      ],
    },
    {
      label: "Finance & analytics",
      items: [
        { to: "/storage/revenue", label: "Revenue Dashboard", icon: CircleDollarSign },
        { to: "/storage/analytics", label: "Reports & Analytics", icon: BarChart3 },
        { to: "/storage/payments", label: "Payments", icon: Wallet },
        { to: "/storage/invoices", label: "Invoices", icon: ReceiptText },
        { to: "/storage/transactions", label: "Transactions", icon: ArrowLeftRight },
      ],
    },
    {
      label: "Account",
      items: [
        { to: "/storage/notifications", label: "Notifications", icon: Bell },
        { to: "/storage/settings", label: "Settings", icon: Settings },
        { to: "/storage/profile", label: "Profile", icon: User },
      ],
    },
  ],
  fpo: [
    { label: "Overview", items: [{ to: "/fpo", label: "Dashboard", icon: Home, end: true }] },
    {
      label: "Organization",
      items: [
        { to: "/fpo/organization", label: "Organization Management", icon: Building2 },
        { to: "/fpo/members", label: "Members", icon: Users },
        { to: "/fpo/directory", label: "Farmer Directory", icon: UsersRound },
        { to: "/fpo/farms", label: "Farm Management", icon: Tractor },
      ],
    },
    {
      label: "Aggregation",
      items: [
        { to: "/fpo/aggregation", label: "Crop Aggregation", icon: Layers },
        { to: "/fpo/aggregation/dashboard", label: "Aggregation Dashboard", icon: BarChart3 },
        { to: "/fpo/quality", label: "Quality Management", icon: FlaskConical },
        { to: "/fpo/lots", label: "Consolidated Lots", icon: Package },
      ],
    },
    {
      label: "Market",
      items: [
        { to: "/fpo/buyers", label: "Buyer Discovery", icon: Store },
        { to: "/fpo/requirements", label: "Buyer Requirements", icon: ClipboardList },
        { to: "/fpo/negotiations", label: "Negotiation Management", icon: Handshake },
        { to: "/fpo/bids", label: "Bids", icon: Gavel },
        { to: "/fpo/orders", label: "Orders Management", icon: ClipboardCheck },
      ],
    },
    {
      label: "Storage & transport",
      items: [
        { to: "/fpo/storage", label: "Storage Discovery", icon: Warehouse },
        { to: "/fpo/bookings", label: "Storage Bookings", icon: CalendarDays },
        { to: "/fpo/transport", label: "Transport Management", icon: Truck },
      ],
    },
    {
      label: "Insights & account",
      items: [
        { to: "/fpo/analytics", label: "Reports & Analytics", icon: BarChart3 },
        { to: "/fpo/revenue", label: "Revenue Overview", icon: CircleDollarSign },
        { to: "/fpo/notifications", label: "Notifications", icon: Bell },
        { to: "/fpo/settings", label: "Settings", icon: Settings },
        { to: "/fpo/profile", label: "Profile", icon: User },
      ],
    },
  ],
};

export const rolePrimaryNav: Record<RoleKey, NavItem[]> = {
  farmer: [
    { to: "/farmer", label: "Home", icon: Home, end: true },
    { to: "/farmer/lots", label: "Lots", icon: Package },
    { to: "/farmer/storage", label: "Storage", icon: Warehouse },
    { to: "/farmer/bids", label: "Bids", icon: Gavel },
  ],
  buyer: [
    { to: "/buyer", label: "Home", icon: Home, end: true },
    { to: "/buyer/market", label: "Market", icon: LayoutGrid },
    { to: "/buyer/bids", label: "Bids", icon: Gavel },
    { to: "/buyer/orders", label: "Orders", icon: ClipboardList },
  ],
  transporter: [
    { to: "/transporter", label: "Home", icon: Home, end: true },
    { to: "/transporter/loads", label: "Loads", icon: Boxes },
    { to: "/transporter/jobs", label: "Jobs", icon: Route },
    { to: "/transporter/fleet", label: "Fleet", icon: Truck },
  ],
  storage: [
    { to: "/storage", label: "Home", icon: Home, end: true },
    { to: "/storage/bookings", label: "Bookings", icon: Calendar },
    { to: "/storage/inventory", label: "Inventory", icon: Boxes },
    { to: "/storage/facilities", label: "Facilities", icon: Warehouse },
  ],
  fpo: [
    { to: "/fpo", label: "Home", icon: Home, end: true },
    { to: "/fpo/members", label: "Members", icon: Users },
    { to: "/fpo/lots", label: "Lots", icon: Layers },
    { to: "/fpo/bids", label: "Bids", icon: Gavel },
  ],
};

export function findNavTrail(
  role: RoleKey,
  pathname: string,
): { group: NavGroup; item: NavItem } | null {
  const groups = roleNav[role];
  for (const group of groups) {
    const exact = group.items.find((item) => item.to === pathname);
    if (exact) return { group, item: exact };
  }
  let best: { group: NavGroup; item: NavItem } | null = null;
  for (const group of groups) {
    for (const item of group.items) {
      if (item.end) continue;
      if (pathname.startsWith(`${item.to}/`) && (!best || item.to.length > best.item.to.length)) {
        best = { group, item };
      }
    }
  }
  return best;
}

export const roleLabels: Record<RoleKey, string> = {
  farmer: "Farmer",
  buyer: "Buyer",
  transporter: "Transporter",
  storage: "Storage Owner",
  fpo: "FPO",
};

export const roleOrder: RoleKey[] = ["farmer", "buyer", "transporter", "storage", "fpo"];
