"use client";

import { Download } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { SummaryStrip, type SummaryItem } from "@/components/admin/directory";
import {
  AreaTrend,
  ComparisonBars,
  DonutChart,
  GaugeRing,
  RevenueBars,
  CHART,
} from "@/components/kit/charts";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import { Card, CardHeader, InfoNote, Tabs } from "@/components/kit/primitives";
import { Button } from "@/components/ui/button";
import { useAdmin } from "@/components/providers/admin-provider";
import { downloadCsv, type CsvRow } from "@/lib/csv";
import { CROPS, NOW, growthSeries, revenueSeries, ROLE_COLORS, type AdminData } from "@/lib/data";
import { platformKpis, produceMix, storageStats } from "@/lib/derive";
import { compactNumber, inr, inrCompact, num } from "@/lib/format";

type Report = {
  id: string;
  label: string;
  description: string;
  metrics: SummaryItem[];
  chartTitle: string;
  chartDescription: string;
  chart: ReactNode;
  tableTitle: string;
  tableDescription: string;
  columns: string[];
  rows: ReactNode[][];
  csvRows: CsvRow[];
  fileName: string;
};

function countBy<T>(rows: T[], key: (row: T) => string) {
  const map = new Map<string, number>();
  for (const row of rows) map.set(key(row), (map.get(key(row)) ?? 0) + 1);
  return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
}

function buildReports(data: AdminData): Report[] {
  const kpis = platformKpis(data);
  const storage = storageStats(data);
  const mix = produceMix(data);
  const daysAgo = (date: string, days: number) =>
    (NOW.getTime() - new Date(date).getTime()) / 86400000 <= days;

  /* ---------------- User growth ---------------- */
  const newUsers =
    data.farmers.filter((f) => daysAgo(f.registeredOn, 30)).length +
    data.buyers.filter((b) => daysAgo(b.registeredOn, 30)).length +
    data.storageOwners.filter((s) => daysAgo(s.registeredOn, 30)).length +
    data.transporters.filter((t) => daysAgo(t.registeredOn, 30)).length +
    data.fpos.filter((f) => daysAgo(f.registeredOn, 30)).length;
  const states = Array.from(
    new Set([...data.farmers.map((f) => f.state), ...data.buyers.map((b) => b.state)]),
  );
  const userStateRows = states.map((state) => {
    const farmers = data.farmers.filter((f) => f.state === state).length;
    const buyers = data.buyers.filter((b) => b.state === state).length;
    const owners = data.storageOwners.filter((s) => s.state === state).length;
    const transporters = data.transporters.filter((t) => t.state === state).length;
    return {
      state,
      farmers,
      buyers,
      owners,
      transporters,
      total: farmers + buyers + owners + transporters,
    };
  });

  /* ---------------- Farmer analytics ---------------- */
  const farmerCropRows = CROPS.map((crop) => {
    const lotRows = data.lots.filter((l) => l.crop === crop.name);
    const farmerCount = new Set(lotRows.map((l) => l.farmerId)).size;
    const qty = lotRows.reduce((s, l) => s + l.qty, 0);
    const avgPrice = lotRows.length
      ? Math.round(lotRows.reduce((s, l) => s + l.expectedPrice, 0) / lotRows.length)
      : 0;
    return { crop: crop.name, farmers: farmerCount, lots: lotRows.length, qty, avgPrice };
  }).sort((a, b) => b.qty - a.qty);

  /* ---------------- Buyer analytics ---------------- */
  const buyerTypes = ["Trader", "Processor", "Exporter", "Retail Chain", "Cooperative"];
  const buyerTypeRows = buyerTypes.map((type) => {
    const buyers = data.buyers.filter((b) => b.businessType === type);
    const ids = new Set(buyers.map((b) => b.id));
    const orders = data.orders.filter((o) => ids.has(o.buyerId));
    const value = orders.reduce((s, o) => s + o.value, 0);
    return {
      type,
      buyers: buyers.length,
      orders: orders.length,
      value,
      avg: orders.length ? value / orders.length : 0,
    };
  });

  /* ---------------- Transport analytics ---------------- */
  const tripStatus = ["Assigned", "Picked Up", "In Transit", "Delivered", "Delayed"];
  const transporterRows = data.transporters
    .map((t) => {
      const trips = data.transports.filter((x) => x.transporterId === t.id);
      return {
        name: t.company,
        trips: trips.length,
        delivered: trips.filter((x) => x.status === "Delivered").length,
        delayed: trips.filter((x) => x.status === "Delayed").length,
      };
    })
    .filter((r) => r.trips > 0)
    .sort((a, b) => b.trips - a.trips)
    .slice(0, 8);

  /* ---------------- Produce analytics ---------------- */
  const cropLotRows = CROPS.map((crop) => {
    const rows = data.lots.filter((l) => l.crop === crop.name);
    return {
      crop: crop.name,
      category: crop.category,
      lots: rows.length,
      qty: rows.reduce((s, l) => s + l.qty, 0),
      avgPrice: rows.length
        ? Math.round(rows.reduce((s, l) => s + l.expectedPrice, 0) / rows.length)
        : 0,
    };
  }).sort((a, b) => b.qty - a.qty);

  /* ---------------- Booking analytics ---------------- */
  const bookingStatusRows = ["Pending", "Confirmed", "Active", "Completed", "Cancelled"].map(
    (status) => {
      const rows = data.bookings.filter((b) => b.status === status);
      return {
        status,
        count: rows.length,
        qty: rows.reduce((s, b) => s + b.qty, 0),
        value: rows.reduce((s, b) => s + b.amount, 0),
      };
    },
  );

  /* ---------------- Order analytics ---------------- */
  const orderStatusRows = ["Processing", "Dispatched", "In Transit", "Delivered", "Cancelled"].map(
    (status) => {
      const rows = data.orders.filter((o) => o.fulfilment === status);
      return { status, count: rows.length, value: rows.reduce((s, o) => s + o.value, 0) };
    },
  );
  const orderValue = data.orders.reduce((s, o) => s + o.value, 0);

  /* ---------------- Finance ---------------- */
  const txTypes = [
    "Order Settlement",
    "Storage Fee",
    "Transport Fee",
    "Platform Commission",
    "Payout",
    "Refund",
  ] as const;
  const financeRows = txTypes.map((type) => {
    const rows = data.transactions.filter((t) => t.type === type);
    return {
      type,
      count: rows.length,
      settled: rows.filter((t) => t.status === "Success").reduce((s, t) => s + t.amount, 0),
      failed: rows.filter((t) => t.status === "Failed").length,
    };
  });

  return [
    {
      id: "users",
      label: "User growth",
      description: "Registration momentum across every participant role on CropNest.",
      metrics: [
        {
          label: "Total registered users",
          value: num(kpis.totalUsers),
          tone: "brand",
          hint: "All five participant roles",
        },
        {
          label: "New in last 30 days",
          value: num(newUsers),
          tone: "info",
          hint: "Farmers, buyers, partners and FPOs",
        },
        {
          label: "Verified participants",
          value: `${Math.round(((kpis.activeFarmers + kpis.activeBuyers + kpis.verifiedFacilities) / Math.max(1, kpis.totalUsers)) * 100)}%`,
          tone: "brand",
          hint: "Cleared KYC or verification",
        },
        {
          label: "States covered",
          value: String(states.length),
          tone: "neutral",
          hint: "Active supply and demand regions",
        },
      ],
      chartTitle: "Monthly registrations",
      chartDescription: "New participant sign-ups over the last 12 months",
      chart: (
        <AreaTrend
          data={growthSeries["12m"]}
          height={280}
          series={[{ key: "registrations", label: "New registrations", color: CHART.brand }]}
          formatter={(v) => num(v)}
          yFormatter={(v) => compactNumber(v)}
        />
      ),
      tableTitle: "Registrations by state",
      tableDescription: "Participant mix across every state on the platform",
      columns: ["State", "Farmers", "Buyers", "Storage owners", "Transporters", "Total"],
      rows: userStateRows
        .sort((a, b) => b.total - a.total)
        .map((r) => [
          r.state,
          num(r.farmers),
          num(r.buyers),
          num(r.owners),
          num(r.transporters),
          num(r.total),
        ]),
      csvRows: userStateRows.map((r) => ({
        State: r.state,
        Farmers: r.farmers,
        Buyers: r.buyers,
        "Storage owners": r.owners,
        Transporters: r.transporters,
        Total: r.total,
      })),
      fileName: "cropnest-report-user-growth.csv",
    },
    {
      id: "farmers",
      label: "Farmer analytics",
      description: "Farmer onboarding, verification coverage and crop-wise lot contribution.",
      metrics: [
        {
          label: "Registered farmers",
          value: num(data.farmers.length),
          tone: "brand",
          hint: `${data.farmers.filter((f) => f.fpoId).length} linked to an FPO`,
        },
        {
          label: "KYC verified",
          value: `${Math.round((data.farmers.filter((f) => f.kyc === "Verified").length / data.farmers.length) * 100)}%`,
          tone: "brand",
          hint: `${data.farmers.filter((f) => f.kyc !== "Verified").length} pending or rejected`,
        },
        {
          label: "Average land holding",
          value: `${(data.farmers.reduce((s, f) => s + f.landAcres, 0) / data.farmers.length).toFixed(1)} acres`,
          tone: "info",
          hint: "Across all registered farmers",
        },
        {
          label: "Farmers listing produce",
          value: num(new Set(data.lots.map((l) => l.farmerId)).size),
          tone: "neutral",
          hint: "At least one lot created",
        },
      ],
      chartTitle: "Farmers by district",
      chartDescription: "Top districts by registered farmer count",
      chart: (
        <ComparisonBars
          rows={countBy(data.farmers, (f) => f.district)
            .slice(0, 7)
            .map(([label, value]) => ({ label, value }))}
          formatter={(v) => `${v} farmers`}
        />
      ),
      tableTitle: "Crop-wise farmer participation",
      tableDescription: "Lots listed, quantity and average expected price by crop",
      columns: ["Crop", "Farmers", "Lots", "Quantity (qtl)", "Avg expected price"],
      rows: farmerCropRows.map((r) => [
        r.crop,
        num(r.farmers),
        num(r.lots),
        num(r.qty),
        inr(r.avgPrice),
      ]),
      csvRows: farmerCropRows.map((r) => ({
        Crop: r.crop,
        Farmers: r.farmers,
        Lots: r.lots,
        "Quantity (qtl)": r.qty,
        "Avg expected price": r.avgPrice,
      })),
      fileName: "cropnest-report-farmers.csv",
    },
    {
      id: "buyers",
      label: "Buyer analytics",
      description: "Purchase demand by buyer segment and business type.",
      metrics: [
        {
          label: "Registered buyers",
          value: num(data.buyers.length),
          tone: "brand",
          hint: `${data.buyers.filter((b) => b.account === "Active").length} active accounts`,
        },
        {
          label: "Orders placed",
          value: num(data.orders.length),
          tone: "info",
          hint: `${inrCompact(orderValue)} gross order value`,
        },
        {
          label: "Average order value",
          value: inrCompact(orderValue / data.orders.length),
          tone: "brand",
          hint: "Across all fulfilled segments",
        },
        {
          label: "Top segment",
          value: buyerTypeRows.slice().sort((a, b) => b.value - a.value)[0]?.type ?? "—",
          tone: "neutral",
          hint: "By order value",
        },
      ],
      chartTitle: "Buyers by business type",
      chartDescription: "Share of registered buyer organisations",
      chart: (
        <DonutChart
          height={230}
          showLegend
          data={buyerTypeRows.map((r, i) => ({
            name: r.type,
            value: r.buyers,
            color: [
              ROLE_COLORS.Farmers,
              ROLE_COLORS.Buyers,
              ROLE_COLORS.Transporters,
              ROLE_COLORS["Storage Owners"],
              ROLE_COLORS.FPOs,
            ][i],
          }))}
          valueFormatter={(v) => num(v)}
        />
      ),
      tableTitle: "Buyer segment performance",
      tableDescription: "Orders and value generated by each business type",
      columns: ["Business type", "Buyers", "Orders", "Order value", "Avg order value"],
      rows: buyerTypeRows.map((r) => [
        r.type,
        num(r.buyers),
        num(r.orders),
        inrCompact(r.value),
        inrCompact(r.avg),
      ]),
      csvRows: buyerTypeRows.map((r) => ({
        "Business type": r.type,
        Buyers: r.buyers,
        Orders: r.orders,
        "Order value": Math.round(r.value),
        "Avg order value": Math.round(r.avg),
      })),
      fileName: "cropnest-report-buyers.csv",
    },
    {
      id: "storage",
      label: "Storage analytics",
      description: "Capacity utilisation and facility health across the cold-chain network.",
      metrics: [
        {
          label: "Facilities",
          value: num(storage.facilities),
          tone: "brand",
          hint: `${storage.operational} operational`,
        },
        {
          label: "Total capacity",
          value: `${compactNumber(storage.totalMt)} MT`,
          tone: "info",
          hint: `${compactNumber(storage.occupiedMt)} MT occupied`,
        },
        {
          label: "Utilisation",
          value: `${storage.utilisation.toFixed(1)}%`,
          tone: "brand",
          hint: `${compactNumber(storage.availableMt)} MT available`,
        },
        {
          label: "Monitoring alerts",
          value: num(storage.monitoringAlerts),
          tone: storage.monitoringAlerts > 0 ? "warning" : "brand",
          hint: "Sensors offline or alerting",
        },
      ],
      chartTitle: "Network utilisation",
      chartDescription: "Occupied capacity as a share of total network capacity",
      chart: (
        <GaugeRing
          value={storage.utilisation}
          sublabel={`${num(storage.occupiedMt)} of ${num(storage.totalMt)} MT`}
        />
      ),
      tableTitle: "Facility utilisation",
      tableDescription: "Every facility sorted by occupancy",
      columns: [
        "Facility",
        "Type",
        "City",
        "Capacity (MT)",
        "Occupied (MT)",
        "Utilisation",
        "Monitoring",
      ],
      rows: data.facilities
        .slice()
        .sort((a, b) => b.occupiedMt / b.totalMt - a.occupiedMt / a.totalMt)
        .slice(0, 12)
        .map((f) => [
          f.name,
          f.type,
          f.city,
          num(f.totalMt),
          num(f.occupiedMt),
          `${Math.round((f.occupiedMt / f.totalMt) * 100)}%`,
          f.tempMonitoring,
        ]),
      csvRows: data.facilities.map((f) => ({
        Facility: f.name,
        Type: f.type,
        City: f.city,
        "Capacity (MT)": f.totalMt,
        "Occupied (MT)": f.occupiedMt,
        Utilisation: `${Math.round((f.occupiedMt / f.totalMt) * 100)}%`,
        Monitoring: f.tempMonitoring,
      })),
      fileName: "cropnest-report-storage.csv",
    },
    {
      id: "transport",
      label: "Transport analytics",
      description: "Consignment pipeline, completion rate and exceptions per fleet partner.",
      metrics: [
        {
          label: "Total consignments",
          value: num(data.transports.length),
          tone: "brand",
          hint: `${data.transports.filter((t) => t.status !== "Delivered").length} active`,
        },
        {
          label: "Delivered",
          value: num(data.transports.filter((t) => t.status === "Delivered").length),
          tone: "brand",
          hint: `${Math.round((data.transports.filter((t) => t.status === "Delivered").length / data.transports.length) * 100)}% completion rate`,
        },
        {
          label: "Delayed",
          value: num(data.transports.filter((t) => t.status === "Delayed").length),
          tone: "warning",
          hint: "Beyond committed ETA",
        },
        {
          label: "Average distance",
          value: `${num(data.transports.reduce((s, t) => s + t.distanceKm, 0) / data.transports.length)} km`,
          tone: "info",
          hint: "Per consignment",
        },
      ],
      chartTitle: "Consignments by status",
      chartDescription: "Current pipeline distribution across all fleets",
      chart: (
        <ComparisonBars
          rows={tripStatus.map((status) => ({
            label: status,
            value: data.transports.filter((t) => t.status === status).length,
          }))}
          formatter={(v) => `${v} consignments`}
        />
      ),
      tableTitle: "Transporter performance",
      tableDescription: "Consignment load and completion by fleet partner",
      columns: ["Transporter", "Consignments", "Delivered", "Delayed", "Completion"],
      rows: transporterRows.map((r) => [
        r.name,
        num(r.trips),
        num(r.delivered),
        num(r.delayed),
        `${Math.round((r.delivered / r.trips) * 100)}%`,
      ]),
      csvRows: transporterRows.map((r) => ({
        Transporter: r.name,
        Consignments: r.trips,
        Delivered: r.delivered,
        Delayed: r.delayed,
      })),
      fileName: "cropnest-report-transport.csv",
    },
    {
      id: "fpos",
      label: "FPO analytics",
      description: "Producer organisation strength, membership and trade contribution.",
      metrics: [
        {
          label: "Registered FPOs",
          value: num(data.fpos.length),
          tone: "brand",
          hint: `${data.fpos.filter((f) => f.verified === "Verified").length} verified`,
        },
        {
          label: "Declared members",
          value: num(data.fpos.reduce((s, f) => s + f.members, 0)),
          tone: "info",
          hint: "Self-reported at registration",
        },
        {
          label: "Farmers mapped on CropNest",
          value: num(data.farmers.filter((f) => f.fpoId).length),
          tone: "brand",
          hint: "Linked to an FPO record",
        },
        {
          label: "FPO order value",
          value: inrCompact(
            data.orders.filter((o) => o.sellerType === "FPO").reduce((s, o) => s + o.value, 0),
          ),
          tone: "brand",
          hint: "Orders sold as FPO seller",
        },
      ],
      chartTitle: "Largest FPOs by membership",
      chartDescription: "Declared member farmers per producer company",
      chart: (
        <ComparisonBars
          rows={data.fpos
            .slice()
            .sort((a, b) => b.members - a.members)
            .slice(0, 7)
            .map((f) => ({
              label: f.name.replace(" Producer Company Ltd.", ""),
              value: f.members,
            }))}
          formatter={(v) => `${num(v)} members`}
        />
      ),
      tableTitle: "FPO directory performance",
      tableDescription: "Membership, mapped farmers and verification status",
      columns: ["FPO", "District", "State", "Declared members", "Mapped farmers", "Verification"],
      rows: data.fpos
        .slice()
        .sort((a, b) => b.members - a.members)
        .map((f) => [
          f.name,
          f.district,
          f.state,
          num(f.members),
          num(data.farmers.filter((x) => x.fpoId === f.id).length),
          f.verified,
        ]),
      csvRows: data.fpos.map((f) => ({
        FPO: f.name,
        District: f.district,
        State: f.state,
        "Declared members": f.members,
        "Mapped farmers": data.farmers.filter((x) => x.fpoId === f.id).length,
        Verification: f.verified,
      })),
      fileName: "cropnest-report-fpos.csv",
    },
    {
      id: "produce",
      label: "Produce analytics",
      description: "Volume, liquidity and crop mix across every lot listed on the platform.",
      metrics: [
        {
          label: "Total lots",
          value: num(data.lots.length),
          tone: "brand",
          hint: `${num(mix.reduce((s, m) => s + m.total, 0))} qtl total volume`,
        },
        {
          label: "Available volume",
          value: `${compactNumber(mix.reduce((s, m) => s + m.available, 0))} qtl`,
          tone: "info",
          hint: "Verified and open to buyers",
        },
        {
          label: "Stored / reserved",
          value: `${compactNumber(mix.reduce((s, m) => s + m.stored, 0))} qtl`,
          tone: "warning",
          hint: "Committed to storage or buyers",
        },
        {
          label: "Grade A share",
          value: `${Math.round((data.lots.filter((l) => l.grade === "A").length / data.lots.length) * 100)}%`,
          tone: "brand",
          hint: "Top quality lots",
        },
      ],
      chartTitle: "Volume by category",
      chartDescription: "Available versus stored volume (quintals)",
      chart: (
        <ComparisonBars
          rows={mix.map((m) => ({
            label: m.category,
            value: m.available,
            secondary: m.stored,
            hint: `${m.lots} lots`,
          }))}
          formatter={(v) => `${num(v)} qtl`}
        />
      ),
      tableTitle: "Crop-wise supply",
      tableDescription: "Lots and expected price by crop",
      columns: ["Crop", "Category", "Lots", "Quantity (qtl)", "Avg expected price"],
      rows: cropLotRows.map((r) => [r.crop, r.category, num(r.lots), num(r.qty), inr(r.avgPrice)]),
      csvRows: cropLotRows.map((r) => ({
        Crop: r.crop,
        Category: r.category,
        Lots: r.lots,
        "Quantity (qtl)": r.qty,
        "Avg expected price": r.avgPrice,
      })),
      fileName: "cropnest-report-produce.csv",
    },
    {
      id: "bookings",
      label: "Booking analytics",
      description: "Storage contract flow, contracted value and facility demand.",
      metrics: [
        {
          label: "Total bookings",
          value: num(data.bookings.length),
          tone: "brand",
          hint: `${data.bookings.filter((b) => b.status === "Pending").length} awaiting approval`,
        },
        {
          label: "Active contracts",
          value: num(data.bookings.filter((b) => b.status === "Active").length),
          tone: "info",
          hint: `${data.bookings.filter((b) => b.status === "Confirmed").length} confirmed`,
        },
        {
          label: "Contracted value",
          value: inrCompact(
            data.bookings.filter((b) => b.status !== "Cancelled").reduce((s, b) => s + b.amount, 0),
          ),
          tone: "brand",
          hint: "Excludes cancelled bookings",
        },
        {
          label: "Cancellation rate",
          value: `${Math.round((data.bookings.filter((b) => b.status === "Cancelled").length / data.bookings.length) * 100)}%`,
          tone: "warning",
          hint: "Of all storage bookings",
        },
      ],
      chartTitle: "Bookings by status",
      chartDescription: "Lifecycle distribution of storage contracts",
      chart: (
        <ComparisonBars
          rows={bookingStatusRows.map((r) => ({
            label: r.status,
            value: r.count,
            hint: inrCompact(r.value),
          }))}
          formatter={(v) => `${v} bookings`}
        />
      ),
      tableTitle: "Booking status ledger",
      tableDescription: "Contracts, quantity and value per lifecycle stage",
      columns: ["Status", "Bookings", "Quantity (qtl)", "Contract value"],
      rows: bookingStatusRows.map((r) => [r.status, num(r.count), num(r.qty), inrCompact(r.value)]),
      csvRows: bookingStatusRows.map((r) => ({
        Status: r.status,
        Bookings: r.count,
        "Quantity (qtl)": r.qty,
        "Contract value": r.value,
      })),
      fileName: "cropnest-report-bookings.csv",
    },
    {
      id: "orders",
      label: "Order analytics",
      description: "Trade value, fulfilment pipeline and crop-wise order performance.",
      metrics: [
        {
          label: "Total orders",
          value: num(data.orders.length),
          tone: "brand",
          hint: `${inrCompact(orderValue)} gross order value`,
        },
        {
          label: "Average order value",
          value: inrCompact(orderValue / data.orders.length),
          tone: "info",
          hint: "Across all crops",
        },
        {
          label: "Delivered",
          value: `${Math.round((data.orders.filter((o) => o.fulfilment === "Delivered").length / data.orders.length) * 100)}%`,
          tone: "brand",
          hint: `${data.orders.filter((o) => o.fulfilment === "Cancelled").length} cancelled`,
        },
        {
          label: "Payment pending",
          value: num(data.orders.filter((o) => o.payment === "Pending").length),
          tone: "warning",
          hint: `${data.orders.filter((o) => o.payment === "Failed").length} failed payments`,
        },
      ],
      chartTitle: "Order value by crop",
      chartDescription: "Top crops ranked by gross order value",
      chart: (
        <ComparisonBars
          rows={CROPS.map((c) => ({
            label: c.name,
            value: data.orders.filter((o) => o.crop === c.name).reduce((s, o) => s + o.value, 0),
          }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 7)}
          formatter={(v) => inrCompact(v)}
        />
      ),
      tableTitle: "Fulfilment pipeline",
      tableDescription: "Orders and value by fulfilment stage",
      columns: ["Fulfilment status", "Orders", "Order value", "Share of orders"],
      rows: orderStatusRows.map((r) => [
        r.status,
        num(r.count),
        inrCompact(r.value),
        `${Math.round((r.count / data.orders.length) * 100)}%`,
      ]),
      csvRows: orderStatusRows.map((r) => ({
        Status: r.status,
        Orders: r.count,
        "Order value": r.value,
      })),
      fileName: "cropnest-report-orders.csv",
    },
    {
      id: "finance",
      label: "Financial analytics",
      description: "Money movement across escrow, settlements, fees, payouts and refunds.",
      metrics: [
        {
          label: "Settled volume",
          value: inrCompact(
            data.transactions
              .filter((t) => t.status === "Success")
              .reduce((s, t) => s + t.amount, 0),
          ),
          tone: "brand",
          hint: `${data.transactions.filter((t) => t.status === "Success").length} successful transactions`,
        },
        {
          label: "Platform revenue",
          value: inrCompact(kpis.revenue),
          tone: "brand",
          hint: "Commission and service fees",
        },
        {
          label: "Pending settlements",
          value: num(data.transactions.filter((t) => t.status === "Pending").length),
          tone: "warning",
          hint: "In the payment pipeline",
        },
        {
          label: "Failed transactions",
          value: num(data.transactions.filter((t) => t.status === "Failed").length),
          tone: "danger",
          hint: "Require finance desk action",
        },
      ],
      chartTitle: "Monthly transaction volume",
      chartDescription: "Gross value processed through CropNest escrow",
      chart: (
        <RevenueBars
          data={revenueSeries.monthly}
          height={280}
          valueFormatter={inrCompact}
          yFormatter={inrCompact}
        />
      ),
      tableTitle: "Value by transaction type",
      tableDescription: "Counts and settled value per ledger category",
      columns: ["Transaction type", "Entries", "Settled value", "Failed entries"],
      rows: financeRows.map((r) => [r.type, num(r.count), inrCompact(r.settled), num(r.failed)]),
      csvRows: financeRows.map((r) => ({
        Type: r.type,
        Entries: r.count,
        "Settled value": r.settled,
        Failed: r.failed,
      })),
      fileName: "cropnest-report-finance.csv",
    },
  ];
}

export default function AnalyticsPage() {
  const { data, toast } = useAdmin();
  const [active, setActive] = useState("users");
  const reports = useMemo(() => buildReports(data), [data]);
  const report = reports.find((r) => r.id === active) ?? reports[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Analytics & reports"
        description="Ten reporting workspaces covering every side of the ecosystem — each with live metrics, interactive charts, detailed tables and CSV export."
        meta={<DemoDataBadge />}
        actions={
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              downloadCsv(report.fileName, report.csvRows);
              toast("Report exported", {
                description: `${report.label} saved as ${report.fileName}.`,
              });
            }}
          >
            <Download className="size-4" />
            Export this report
          </Button>
        }
      />

      <Tabs
        ariaLabel="Report categories"
        variant="pill"
        value={active}
        onChange={setActive}
        tabs={reports.map((r) => ({ value: r.id, label: r.label }))}
        className="w-full"
      />

      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground">
            {report.label}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{report.description}</p>
        </div>

        <SummaryStrip items={report.metrics} />

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
          <Card className="xl:col-span-3">
            <CardHeader title={report.chartTitle} description={report.chartDescription} />
            <div className="px-5 pb-5 sm:px-6">{report.chart}</div>
          </Card>
          <Card className="overflow-hidden xl:col-span-2">
            <CardHeader title={report.tableTitle} description={report.tableDescription} />
            <div className="scroll-slim max-h-[380px] overflow-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead className="sticky top-0">
                  <tr className="border-y border-border bg-subtle text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    {report.columns.map((c) => (
                      <th
                        key={c}
                        scope="col"
                        className="px-4 py-2.5 whitespace-nowrap first:pl-5 last:pr-5"
                      >
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row, idx) => (
                    <tr
                      key={idx}
                      className="border-b border-border/70 last:border-0 hover:bg-row-hover"
                    >
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          className={`px-4 py-2.5 whitespace-nowrap first:pl-5 last:pr-5 ${ci === 0 ? "font-medium text-foreground" : "num text-muted-foreground"}`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>

      <InfoNote tone="neutral">
        All reports are computed live from the in-memory demonstration dataset. Exporting a report
        downloads the full underlying rows as CSV, not just the visible table.
      </InfoNote>
    </div>
  );
}
