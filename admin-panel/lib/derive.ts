import type { AdminData, Booking, Order, ProduceLot, VerificationType } from "@/lib/data";
import { CROP_CATEGORIES, ROLE_COLORS } from "@/lib/data";

export function platformKpis(data: AdminData) {
  const totalUsers =
    data.farmers.length +
    data.buyers.length +
    data.storageOwners.length +
    data.transporters.length +
    data.fpos.length;
  const activeFarmers = data.farmers.filter((f) => f.account === "Active").length;
  const activeBuyers = data.buyers.filter((b) => b.account === "Active").length;
  const verifiedFacilities = data.facilities.filter((f) => f.verification === "Verified").length;
  const activeBookings = data.bookings.filter((b) => b.status === "Active").length;
  const pendingBookings = data.bookings.filter((b) => b.status === "Pending").length;
  const orderValue = data.orders.reduce((sum, o) => sum + o.value, 0);
  const revenue = data.transactions
    .filter((t) => t.type === "Platform Commission" && t.status === "Success")
    .reduce((sum, t) => sum + t.amount, 0);
  const storageTotal = data.facilities.reduce((sum, f) => sum + f.totalMt, 0);
  const storageOccupied = data.facilities.reduce((sum, f) => sum + f.occupiedMt, 0);

  return {
    totalUsers,
    activeFarmers,
    activeBuyers,
    totalBuyers: data.buyers.length,
    facilities: data.facilities.length,
    verifiedFacilities,
    totalLots: data.lots.length,
    activeBookings,
    pendingBookings,
    totalOrders: data.orders.length,
    orderValue,
    revenue,
    storageTotal,
    storageOccupied,
    storageUtilisation: storageTotal ? (storageOccupied / storageTotal) * 100 : 0,
  };
}

export function storageStats(data: AdminData) {
  const totalMt = data.facilities.reduce((sum, f) => sum + f.totalMt, 0);
  const occupiedMt = data.facilities.reduce((sum, f) => sum + f.occupiedMt, 0);
  return {
    totalMt,
    occupiedMt,
    availableMt: totalMt - occupiedMt,
    utilisation: totalMt ? (occupiedMt / totalMt) * 100 : 0,
    facilities: data.facilities.length,
    operational: data.facilities.filter((f) => f.maintenance === "Operational").length,
    underMaintenance: data.facilities.filter((f) => f.maintenance === "Under Maintenance").length,
    monitoringAlerts: data.facilities.filter((f) => f.tempMonitoring !== "Online").length,
  };
}

export function roleDistribution(data: AdminData) {
  const rows = [
    { name: "Farmers", value: data.farmers.length },
    { name: "Buyers", value: data.buyers.length },
    { name: "Storage Owners", value: data.storageOwners.length },
    { name: "Transporters", value: data.transporters.length },
    { name: "FPOs", value: data.fpos.length },
  ];
  return rows.map((r) => ({ ...r, color: ROLE_COLORS[r.name as keyof typeof ROLE_COLORS] }));
}

export function produceMix(data: AdminData) {
  return CROP_CATEGORIES.map((category) => {
    const of = data.lots.filter((l) => l.category === category);
    const sum = (statuses: ProduceLot["status"][]) =>
      of.filter((l) => statuses.includes(l.status)).reduce((s, l) => s + l.qty, 0);
    return {
      category,
      available: sum(["Available", "Verified"]),
      stored: sum(["Stored", "Reserved"]),
      sold: sum(["Sold", "Completed"]),
      total: of.reduce((s, l) => s + l.qty, 0),
      lots: of.length,
    };
  });
}

export type ActivityItem = {
  id: string;
  kind: "farmer" | "buyer" | "booking" | "order" | "verification" | "payment";
  title: string;
  detail: string;
  at: string;
  href: string;
};

export function activityFeed(data: AdminData, limit = 8): ActivityItem[] {
  const items: ActivityItem[] = [];

  data.farmers
    .slice()
    .sort((a, b) => (a.registeredOn < b.registeredOn ? 1 : -1))
    .slice(0, 5)
    .forEach((f) =>
      items.push({
        id: `act-${f.id}`,
        kind: "farmer",
        title: `New farmer registered — ${f.name}`,
        detail: `${f.village}, ${f.district} · ${f.crops[0]} · ${f.landAcres} acres`,
        at: `${f.registeredOn}T09:10:00+05:30`,
        href: `/farmers/${f.id}`,
      }),
    );

  data.bookings
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, 4)
    .forEach((b) =>
      items.push({
        id: `act-${b.id}`,
        kind: "booking",
        title: `Storage booking ${b.status.toLowerCase()} — ${b.id}`,
        detail: `${b.crop} · ${b.qty} qtl · ${b.chamber}`,
        at: b.createdAt,
        href: "/bookings",
      }),
    );

  data.orders.slice(0, 60).forEach((o, idx) => {
    if (idx % 7 !== 0) return;
    items.push({
      id: `act-${o.id}`,
      kind: "order",
      title: `Order ${o.fulfilment.toLowerCase()} — ${o.id}`,
      detail: `${o.crop} · ${o.qty} qtl · ${o.destination}`,
      at: `${o.date}T14:20:00+05:30`,
      href: "/orders",
    });
  });

  data.verifications.slice(0, 6).forEach((v) => {
    if (v.status !== "Pending") return;
    items.push({
      id: `act-${v.id}`,
      kind: "verification",
      title: `${v.type} request from ${v.applicant}`,
      detail: `${v.meta}`,
      at: v.submittedAt,
      href: "/verification",
    });
  });

  return items.sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, limit);
}

export function pendingActions(data: AdminData) {
  const pending = (type: VerificationType) =>
    data.verifications.filter((v) => v.type === type && v.status === "Pending").length;
  const disputesOpen = data.disputes.filter(
    (d) => d.status === "Open" || d.status === "Under Review" || d.status === "Escalated",
  ).length;
  const paymentIssues = data.transactions.filter(
    (t) => t.status === "Failed" || t.status === "Pending",
  ).length;
  return [
    {
      label: "Pending KYC verifications",
      count: pending("Farmer KYC") + pending("Buyer KYC"),
      href: "/verification",
      tone: "warning" as const,
    },
    {
      label: "Unverified storage facilities",
      count: pending("Storage Facility"),
      href: "/verification?tab=Storage%20Facility",
      tone: "info" as const,
    },
    { label: "Open disputes", count: disputesOpen, href: "/disputes", tone: "danger" as const },
    {
      label: "Booking approvals",
      count: data.bookings.filter((b) => b.status === "Pending").length,
      href: "/bookings?status=Pending",
      tone: "warning" as const,
    },
    {
      label: "Payment issues",
      count: paymentIssues,
      href: "/payments?status=Issue",
      tone: "neutral" as const,
    },
  ];
}

export function topCropsByValue(data: AdminData, limit = 5) {
  const map = new Map<string, { crop: string; value: number; qty: number; orders: number }>();
  for (const o of data.orders) {
    if (o.fulfilment === "Cancelled") continue;
    const row = map.get(o.crop) ?? { crop: o.crop, value: 0, qty: 0, orders: 0 };
    row.value += o.value;
    row.qty += o.qty;
    row.orders += 1;
    map.set(o.crop, row);
  }
  return Array.from(map.values())
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

export function marketMovers(data: AdminData) {
  const map = new Map<
    string,
    { crop: string; category: string; prices: number[]; changes: number[]; arrivals: number }
  >();
  for (const row of data.market) {
    const item = map.get(row.crop) ?? {
      crop: row.crop,
      category: row.category,
      prices: [],
      changes: [],
      arrivals: 0,
    };
    item.prices.push(row.modalPrice);
    item.changes.push(row.changePct);
    item.arrivals += row.arrivals;
    map.set(row.crop, item);
  }
  return Array.from(map.values())
    .map((c) => ({
      crop: c.crop,
      category: c.category,
      avgPrice: Math.round(c.prices.reduce((s, p) => s + p, 0) / c.prices.length),
      changePct: Number((c.changes.reduce((s, p) => s + p, 0) / c.changes.length).toFixed(1)),
      arrivals: c.arrivals,
    }))
    .sort((a, b) => b.changePct - a.changePct);
}

export function bookingProgress(booking: Booking) {
  const start = new Date(booking.startDate).getTime();
  const end = new Date(booking.endDate).getTime();
  const now = Date.now();
  if (end <= start) return booking.status === "Completed" ? 100 : 0;
  if (booking.status === "Completed") return 100;
  if (booking.status === "Cancelled") return 0;
  return Math.max(0, Math.min(100, Math.round(((now - start) / (end - start)) * 100)));
}

export function orderTimeline(order: Order) {
  const steps: { label: string; done: boolean; hint: string }[] = [
    {
      label: "Order placed",
      done: true,
      hint: `Buyer confirmed ${order.qty} qtl of ${order.crop}`,
    },
    {
      label: "Payment",
      done: order.payment === "Paid",
      hint: order.payment === "Paid" ? "Escrow funded" : `Payment ${order.payment.toLowerCase()}`,
    },
    {
      label: "Dispatch",
      done: ["Dispatched", "In Transit", "Delivered"].includes(order.fulfilment),
      hint: "Handover to transporter",
    },
    {
      label: "In transit",
      done: ["In Transit", "Delivered"].includes(order.fulfilment),
      hint: `Towards ${order.destination}`,
    },
    {
      label: "Delivered",
      done: order.fulfilment === "Delivered",
      hint: "Weighbridge verified at buyer gate",
    },
    {
      label: "Settlement released",
      done: order.fulfilment === "Delivered" && order.payment === "Paid",
      hint: "Payout to seller wallet",
    },
  ];
  return steps;
}
