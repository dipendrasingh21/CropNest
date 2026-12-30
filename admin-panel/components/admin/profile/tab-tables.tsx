"use client";

import Link from "next/link";
import { DataTable, type Column } from "@/components/kit/data-table";
import { ProgressBar, StatusBadge } from "@/components/kit/primitives";
import type { Lookups } from "@/components/admin/lookups";
import type {
  Booking,
  Chamber,
  Driver,
  Facility,
  Farmer,
  Order,
  ProduceLot,
  Transaction,
  Transport,
  Vehicle,
} from "@/lib/data";
import { compactNumber, formatDate, inr, num } from "@/lib/format";
import type { CsvRow } from "@/lib/csv";

export function TabTable<T>({
  rows,
  columns,
  getRowId,
  searchText,
  searchPlaceholder = "Search…",
  exportFileName,
  exportRow,
  emptyDescription,
  pageSize = 6,
}: {
  rows: T[];
  columns: Column<T>[];
  getRowId: (row: T) => string;
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  exportFileName: string;
  exportRow: (row: T) => CsvRow;
  emptyDescription?: string;
  pageSize?: number;
}) {
  return (
    <DataTable<T>
      rows={rows}
      columns={columns}
      getRowId={getRowId}
      searchText={searchText}
      searchPlaceholder={searchPlaceholder}
      pageSize={pageSize}
      exportFileName={exportFileName}
      exportRows={(list) => list.map(exportRow)}
      emptyState={
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-semibold text-foreground">Nothing here yet</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
            {emptyDescription ?? "Records linked to this profile will appear here."}
          </p>
        </div>
      }
    />
  );
}

/* ------------------------------------------------------------------ */
/* Produce lots                                                        */
/* ------------------------------------------------------------------ */

export function lotColumns(
  lookups: Lookups,
  opts?: { hideFarmer?: boolean },
): Column<ProduceLot>[] {
  const cols: Column<ProduceLot>[] = [
    {
      key: "lot",
      header: "Lot",
      sortValue: (l) => l.id,
      cell: (l) => (
        <div className="leading-tight">
          <Link
            href={`/produce-lots?lot=${l.id}`}
            className="font-mono text-xs font-medium text-foreground hover:text-brand-ink hover:underline"
          >
            {l.id}
          </Link>
          <p className="text-[11px] text-muted-foreground">
            {l.crop} · Grade {l.grade}
          </p>
        </div>
      ),
    },
  ];
  if (!opts?.hideFarmer) {
    cols.push({
      key: "farmer",
      header: "Farmer",
      sortValue: (l) => lookups.farmerName(l.farmerId),
      cell: (l) => (
        <Link href={`/farmers/${l.farmerId}`} className="hover:text-brand-ink hover:underline">
          {lookups.farmerName(l.farmerId)}
        </Link>
      ),
    });
  }
  cols.push(
    {
      key: "qty",
      header: "Quantity",
      align: "right",
      sortValue: (l) => l.qty,
      cell: (l) => <span className="num font-medium">{num(l.qty)} qtl</span>,
    },
    {
      key: "harvest",
      header: "Harvest / moisture",
      sortValue: (l) => l.harvestDate,
      cell: (l) => (
        <div className="leading-tight">
          <p className="num">{formatDate(l.harvestDate)}</p>
          <p className="num text-[11px] text-muted-foreground">{l.moisture}% moisture</p>
        </div>
      ),
      className: "hidden lg:table-cell",
    },
    {
      key: "price",
      header: "Expected price",
      align: "right",
      sortValue: (l) => l.expectedPrice,
      cell: (l) => <span className="num">{inr(l.expectedPrice)}</span>,
    },
    {
      key: "status",
      header: "Status",
      sortValue: (l) => l.status,
      cell: (l) => <StatusBadge status={l.status} />,
    },
  );
  return cols;
}

export function lotExportRow(l: ProduceLot, lookups: Lookups): CsvRow {
  return {
    "Lot ID": l.id,
    Farmer: lookups.farmerName(l.farmerId),
    Crop: l.crop,
    Category: l.category,
    "Quantity (qtl)": l.qty,
    Grade: l.grade,
    "Moisture (%)": l.moisture,
    Harvested: l.harvestDate,
    "Expected price": l.expectedPrice,
    Status: l.status,
    Verification: l.verification,
  };
}

/* ------------------------------------------------------------------ */
/* Bookings                                                            */
/* ------------------------------------------------------------------ */

export function bookingColumns(
  lookups: Lookups,
  opts?: { hideFarmer?: boolean },
): Column<Booking>[] {
  const cols: Column<Booking>[] = [
    {
      key: "id",
      header: "Booking",
      sortValue: (b) => b.id,
      cell: (b) => (
        <div className="leading-tight">
          <Link
            href={`/bookings?booking=${b.id}`}
            className="font-mono text-xs font-medium text-foreground hover:text-brand-ink hover:underline"
          >
            {b.id}
          </Link>
          <p className="text-[11px] text-muted-foreground">
            {b.crop} · {num(b.qty)} qtl
          </p>
        </div>
      ),
    },
  ];
  if (!opts?.hideFarmer) {
    cols.push({
      key: "farmer",
      header: "Farmer",
      sortValue: (b) => lookups.farmerName(b.farmerId),
      cell: (b) => (
        <Link href={`/farmers/${b.farmerId}`} className="hover:text-brand-ink hover:underline">
          {lookups.farmerName(b.farmerId)}
        </Link>
      ),
    });
  }
  cols.push(
    {
      key: "facility",
      header: "Facility / chamber",
      sortValue: (b) => lookups.facilityName(b.facilityId),
      cell: (b) => {
        const facility = lookups.facility(b.facilityId);
        return (
          <div className="leading-tight">
            <p className="max-w-44 truncate">{facility?.name ?? "—"}</p>
            <p className="text-[11px] text-muted-foreground">
              {b.chamber} · {facility?.city}
            </p>
          </div>
        );
      },
      className: "hidden lg:table-cell",
    },
    {
      key: "period",
      header: "Storage period",
      sortValue: (b) => b.startDate,
      cell: (b) => (
        <div className="num leading-tight">
          <p>{formatDate(b.startDate)}</p>
          <p className="text-[11px] text-muted-foreground">to {formatDate(b.endDate)}</p>
        </div>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      sortValue: (b) => b.amount,
      cell: (b) => <span className="num font-medium">{inr(b.amount)}</span>,
    },
    {
      key: "status",
      header: "Status",
      sortValue: (b) => b.status,
      cell: (b) => <StatusBadge status={b.status} />,
    },
  );
  return cols;
}

export function bookingExportRow(b: Booking, lookups: Lookups): CsvRow {
  return {
    "Booking ID": b.id,
    Farmer: lookups.farmerName(b.farmerId),
    "Lot ID": b.lotId,
    Facility: lookups.facilityName(b.facilityId),
    Chamber: b.chamber,
    Crop: b.crop,
    "Quantity (qtl)": b.qty,
    "Start date": b.startDate,
    "End date": b.endDate,
    "Amount (INR)": b.amount,
    Status: b.status,
  };
}

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

export function orderColumns(lookups: Lookups): Column<Order>[] {
  return [
    {
      key: "id",
      header: "Order",
      sortValue: (o) => o.id,
      cell: (o) => (
        <div className="leading-tight">
          <Link
            href={`/orders?order=${o.id}`}
            className="font-mono text-xs font-medium text-foreground hover:text-brand-ink hover:underline"
          >
            {o.id}
          </Link>
          <p className="num text-[11px] text-muted-foreground">{formatDate(o.date)}</p>
        </div>
      ),
    },
    {
      key: "buyer",
      header: "Buyer",
      sortValue: (o) => lookups.buyerName(o.buyerId),
      cell: (o) => (
        <Link href={`/buyers/${o.buyerId}`} className="hover:text-brand-ink hover:underline">
          {lookups.buyerName(o.buyerId)}
        </Link>
      ),
    },
    {
      key: "seller",
      header: "Seller",
      sortValue: (o) => lookups.sellerName(o.sellerType, o.sellerId),
      cell: (o) => (
        <div className="leading-tight">
          <p className="max-w-44 truncate">{lookups.sellerName(o.sellerType, o.sellerId)}</p>
          <p className="text-[11px] text-muted-foreground">{o.sellerType}</p>
        </div>
      ),
      className: "hidden lg:table-cell",
    },
    {
      key: "produce",
      header: "Produce",
      sortValue: (o) => o.crop,
      cell: (o) => (
        <div className="leading-tight">
          <p>{o.crop}</p>
          <p className="num text-[11px] text-muted-foreground">
            {num(o.qty)} qtl × {inr(o.rate)}
          </p>
        </div>
      ),
    },
    {
      key: "value",
      header: "Order value",
      align: "right",
      sortValue: (o) => o.value,
      cell: (o) => <span className="num font-medium">{inr(o.value)}</span>,
    },
    {
      key: "payment",
      header: "Payment",
      sortValue: (o) => o.payment,
      cell: (o) => <StatusBadge status={o.payment} />,
    },
    {
      key: "fulfilment",
      header: "Fulfilment",
      sortValue: (o) => o.fulfilment,
      cell: (o) => <StatusBadge status={o.fulfilment} />,
    },
  ];
}

export function orderExportRow(o: Order, lookups: Lookups): CsvRow {
  return {
    "Order ID": o.id,
    Buyer: lookups.buyerName(o.buyerId),
    Seller: lookups.sellerName(o.sellerType, o.sellerId),
    "Seller type": o.sellerType,
    Produce: o.crop,
    "Quantity (qtl)": o.qty,
    "Rate (INR/qtl)": o.rate,
    "Order value (INR)": o.value,
    "Order date": o.date,
    Payment: o.payment,
    Fulfilment: o.fulfilment,
    Destination: o.destination,
  };
}

/* ------------------------------------------------------------------ */
/* Transactions                                                        */
/* ------------------------------------------------------------------ */

export function transactionColumns(opts?: { hideUser?: boolean }): Column<Transaction>[] {
  const cols: Column<Transaction>[] = [
    {
      key: "id",
      header: "Transaction",
      sortValue: (t) => t.id,
      cell: (t) => (
        <div className="leading-tight">
          <Link
            href={`/payments?txn=${t.id}`}
            className="font-mono text-xs font-medium text-foreground hover:text-brand-ink hover:underline"
          >
            {t.id}
          </Link>
          <p className="text-[11px] text-muted-foreground">Ref {t.refId}</p>
        </div>
      ),
    },
  ];
  if (!opts?.hideUser) {
    cols.push({
      key: "user",
      header: "User",
      sortValue: (t) => t.userName,
      cell: (t) => (
        <div className="leading-tight">
          <p className="max-w-44 truncate">{t.userName}</p>
          <p className="text-[11px] text-muted-foreground">{t.role}</p>
        </div>
      ),
    });
  }
  cols.push(
    { key: "type", header: "Type", sortValue: (t) => t.type, cell: (t) => t.type },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      sortValue: (t) => t.amount,
      cell: (t) => <span className="num font-medium">{inr(t.amount)}</span>,
    },
    {
      key: "method",
      header: "Method",
      sortValue: (t) => t.method,
      cell: (t) => t.method,
      className: "hidden md:table-cell",
    },
    {
      key: "date",
      header: "Date",
      sortValue: (t) => t.date,
      cell: (t) => <span className="num text-muted-foreground">{formatDate(t.date)}</span>,
      className: "hidden lg:table-cell",
    },
    {
      key: "status",
      header: "Status",
      sortValue: (t) => t.status,
      cell: (t) => <StatusBadge status={t.status} />,
    },
  );
  return cols;
}

export function transactionExportRow(t: Transaction): CsvRow {
  return {
    "Transaction ID": t.id,
    User: t.userName,
    Role: t.role,
    Type: t.type,
    "Amount (INR)": t.amount,
    Method: t.method,
    Date: t.date,
    Status: t.status,
    Reference: t.refId,
  };
}

/* ------------------------------------------------------------------ */
/* Transport                                                           */
/* ------------------------------------------------------------------ */

export function transportColumns(
  lookups: Lookups,
  opts?: { hideTransporter?: boolean },
): Column<Transport>[] {
  const cols: Column<Transport>[] = [
    {
      key: "id",
      header: "Consignment",
      sortValue: (t) => t.id,
      cell: (t) => (
        <div className="leading-tight">
          <Link
            href={`/transport?t=${t.id}`}
            className="font-mono text-xs font-medium text-foreground hover:text-brand-ink hover:underline"
          >
            {t.id}
          </Link>
          <p className="font-mono text-[11px] text-muted-foreground">Order {t.orderId}</p>
        </div>
      ),
    },
    {
      key: "route",
      header: "Route",
      sortValue: (t) => t.pickup,
      cell: (t) => (
        <div className="leading-tight">
          <p className="max-w-48 truncate">{t.pickup}</p>
          <p className="max-w-48 truncate text-[11px] text-muted-foreground">→ {t.delivery}</p>
        </div>
      ),
    },
  ];
  if (!opts?.hideTransporter) {
    cols.push({
      key: "transporter",
      header: "Transporter",
      sortValue: (t) => lookups.transporterName(t.transporterId),
      cell: (t) => (
        <Link
          href={`/transporters/${t.transporterId}`}
          className="hover:text-brand-ink hover:underline"
        >
          {lookups.transporterName(t.transporterId)}
        </Link>
      ),
      className: "hidden xl:table-cell",
    });
  }
  cols.push(
    {
      key: "vehicle",
      header: "Vehicle / driver",
      sortValue: (t) => lookups.vehicle(t.vehicleId)?.regNo ?? "",
      cell: (t) => (
        <div className="leading-tight">
          <p className="font-mono text-xs">{lookups.vehicle(t.vehicleId)?.regNo ?? "—"}</p>
          <p className="text-[11px] text-muted-foreground">
            {lookups.driver(t.driverId)?.name ?? "—"}
          </p>
        </div>
      ),
      className: "hidden lg:table-cell",
    },
    {
      key: "eta",
      header: "Pickup / ETA",
      sortValue: (t) => t.pickupDate,
      cell: (t) => (
        <div className="num leading-tight">
          <p>{formatDate(t.pickupDate)}</p>
          <p className="text-[11px] text-muted-foreground">ETA {formatDate(t.eta)}</p>
        </div>
      ),
    },
    {
      key: "progress",
      header: "Progress",
      sortValue: (t) => t.progress,
      cell: (t) => (
        <div className="min-w-24">
          <p className="num text-xs font-medium text-foreground">{t.progress}%</p>
          <ProgressBar
            value={t.progress}
            tone={t.status === "Delayed" ? "warning" : "brand"}
            className="mt-1.5"
            label={`${t.id} progress`}
          />
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (t) => t.status,
      cell: (t) => <StatusBadge status={t.status} />,
    },
  );
  return cols;
}

export function transportExportRow(t: Transport, lookups: Lookups): CsvRow {
  return {
    "Transport ID": t.id,
    "Order ID": t.orderId,
    Transporter: lookups.transporterName(t.transporterId),
    Vehicle: lookups.vehicle(t.vehicleId)?.regNo ?? "",
    Driver: lookups.driver(t.driverId)?.name ?? "",
    Pickup: t.pickup,
    Delivery: t.delivery,
    "Pickup date": t.pickupDate,
    ETA: t.eta,
    Status: t.status,
    "Progress (%)": t.progress,
    "Distance (km)": t.distanceKm,
  };
}

/* ------------------------------------------------------------------ */
/* Facilities + chambers                                               */
/* ------------------------------------------------------------------ */

export function facilityColumns(lookups: Lookups): Column<Facility>[] {
  return [
    {
      key: "name",
      header: "Facility",
      sortValue: (f) => f.name,
      cell: (f) => (
        <div className="leading-tight">
          <Link
            href={`/storage-owners/${f.ownerId}?tab=facilities`}
            className="font-medium text-foreground hover:text-brand-ink hover:underline"
          >
            {f.name}
          </Link>
          <p className="text-[11px] text-muted-foreground">
            <span className="font-mono">{f.id}</span> · {f.type}
          </p>
        </div>
      ),
    },
    {
      key: "location",
      header: "Location",
      sortValue: (f) => f.state + f.city,
      cell: (f) => (
        <div className="leading-tight">
          <p>{f.city}</p>
          <p className="text-[11px] text-muted-foreground">{f.state}</p>
        </div>
      ),
    },
    {
      key: "capacity",
      header: "Capacity",
      sortValue: (f) => f.totalMt,
      cell: (f) => {
        const pct = Math.round((f.occupiedMt / f.totalMt) * 100);
        return (
          <div className="min-w-28">
            <p className="num flex items-baseline justify-between text-xs">
              <span className="font-medium text-foreground">
                {compactNumber(f.occupiedMt)} / {compactNumber(f.totalMt)} MT
              </span>
              <span className="text-muted-foreground">{pct}%</span>
            </p>
            <ProgressBar
              value={pct}
              tone={pct > 90 ? "warning" : "brand"}
              className="mt-1.5"
              label={`${f.name} occupancy`}
            />
          </div>
        );
      },
    },
    {
      key: "monitoring",
      header: "Monitoring",
      sortValue: (f) => f.tempMonitoring,
      cell: (f) => <StatusBadge status={f.tempMonitoring} />,
    },
    {
      key: "verification",
      header: "Verification",
      sortValue: (f) => f.verification,
      cell: (f) => <StatusBadge status={f.verification} />,
    },
    {
      key: "maintenance",
      header: "Maintenance",
      sortValue: (f) => f.maintenance,
      cell: (f) => <StatusBadge status={f.maintenance} />,
    },
  ];
}

export function facilityExportRow(f: Facility, lookups: Lookups): CsvRow {
  return {
    "Facility ID": f.id,
    Facility: f.name,
    Owner: lookups.owner(f.ownerId)?.company ?? "—",
    Type: f.type,
    City: f.city,
    State: f.state,
    "Total capacity (MT)": f.totalMt,
    "Occupied (MT)": f.occupiedMt,
    Monitoring: f.tempMonitoring,
    Verification: f.verification,
    Maintenance: f.maintenance,
  };
}

export function chamberColumns(): Column<Chamber>[] {
  return [
    {
      key: "name",
      header: "Chamber",
      sortValue: (c) => c.name,
      cell: (c) => (
        <div className="leading-tight">
          <p className="font-medium text-foreground">{c.name}</p>
          <p className="font-mono text-[11px] text-muted-foreground">{c.id}</p>
        </div>
      ),
    },
    { key: "crop", header: "Crop", sortValue: (c) => c.crop, cell: (c) => c.crop },
    {
      key: "capacity",
      header: "Occupancy",
      sortValue: (c) => c.occupiedMt,
      cell: (c) => {
        const pct = c.capacityMt ? Math.round((c.occupiedMt / c.capacityMt) * 100) : 0;
        return (
          <div className="min-w-28">
            <p className="num flex items-baseline justify-between text-xs">
              <span className="font-medium text-foreground">
                {num(c.occupiedMt)} / {num(c.capacityMt)} MT
              </span>
              <span className="text-muted-foreground">{pct}%</span>
            </p>
            <ProgressBar value={pct} className="mt-1.5" label={`${c.name} occupancy`} />
          </div>
        );
      },
    },
    {
      key: "temp",
      header: "Temperature",
      align: "right",
      sortValue: (c) => c.temperatureC,
      cell: (c) => (
        <span
          className={`num font-medium ${Math.abs(c.temperatureC - c.targetC) > 1.5 ? "text-warning-ink" : "text-foreground"}`}
        >
          {c.temperatureC.toFixed(1)}°C{" "}
          <span className="text-[11px] font-normal text-muted-foreground">/ {c.targetC}°C</span>
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (c) => c.status,
      cell: (c) => <StatusBadge status={c.status} />,
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Fleet                                                               */
/* ------------------------------------------------------------------ */

export function vehicleColumns(lookups: Lookups): Column<Vehicle>[] {
  return [
    {
      key: "regNo",
      header: "Vehicle",
      sortValue: (v) => v.regNo,
      cell: (v) => (
        <div className="leading-tight">
          <p className="font-mono text-xs font-medium text-foreground">{v.regNo}</p>
          <p className="text-[11px] text-muted-foreground">
            {v.category} · {v.id}
          </p>
        </div>
      ),
    },
    {
      key: "capacity",
      header: "Capacity",
      align: "right",
      sortValue: (v) => v.capacityMt,
      cell: (v) => <span className="num font-medium">{v.capacityMt} MT</span>,
    },
    {
      key: "driver",
      header: "Assigned driver",
      sortValue: (v) => lookups.driver(v.driverId)?.name ?? "",
      cell: (v) => (
        <div className="leading-tight">
          <p>{lookups.driver(v.driverId)?.name ?? "Unassigned"}</p>
          <p className="num text-[11px] text-muted-foreground">
            {lookups.driver(v.driverId)?.phone ?? "—"}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (v) => v.status,
      cell: (v) => <StatusBadge status={v.status} />,
    },
    {
      key: "maintenance",
      header: "Maintenance",
      sortValue: (v) => v.maintenance,
      cell: (v) => (
        <div className="leading-tight">
          <StatusBadge status={v.maintenance} />
          <p className="num mt-1 text-[11px] text-muted-foreground">
            Serviced {formatDate(v.lastService)}
          </p>
        </div>
      ),
    },
  ];
}

export function driverColumns(): Column<Driver>[] {
  return [
    {
      key: "name",
      header: "Driver",
      sortValue: (d) => d.name,
      cell: (d) => (
        <div className="leading-tight">
          <p className="font-medium text-foreground">{d.name}</p>
          <p className="font-mono text-[11px] text-muted-foreground">{d.licenseNo}</p>
        </div>
      ),
    },
    { key: "phone", header: "Phone", cell: (d) => <span className="num">{d.phone}</span> },
    {
      key: "experience",
      header: "Experience",
      align: "right",
      sortValue: (d) => d.experienceYears,
      cell: (d) => <span className="num">{d.experienceYears} yrs</span>,
    },
    {
      key: "rating",
      header: "Rating",
      align: "right",
      sortValue: (d) => d.rating,
      cell: (d) => <span className="num font-medium">{d.rating.toFixed(1)} ★</span>,
    },
    {
      key: "status",
      header: "Status",
      sortValue: (d) => d.status,
      cell: (d) => <StatusBadge status={d.status} />,
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Farmers (FPO members)                                               */
/* ------------------------------------------------------------------ */

export function memberColumns(lookups: Lookups, lotCounts: Map<string, number>): Column<Farmer>[] {
  return [
    {
      key: "name",
      header: "Farmer",
      sortValue: (f) => f.name,
      cell: (f) => (
        <div className="leading-tight">
          <Link
            href={`/farmers/${f.id}`}
            className="font-medium text-foreground hover:text-brand-ink hover:underline"
          >
            {f.name}
          </Link>
          <p className="font-mono text-[11px] text-muted-foreground">{f.id}</p>
        </div>
      ),
    },
    {
      key: "location",
      header: "Location",
      sortValue: (f) => f.state + f.district,
      cell: (f) => (
        <div className="leading-tight">
          <p>{f.village}</p>
          <p className="text-[11px] text-muted-foreground">
            {f.district} · {f.state}
          </p>
        </div>
      ),
    },
    {
      key: "land",
      header: "Land",
      align: "right",
      sortValue: (f) => f.landAcres,
      cell: (f) => <span className="num">{f.landAcres} acres</span>,
    },
    {
      key: "crops",
      header: "Crops",
      cell: (f) => <span className="text-xs text-muted-foreground">{f.crops.join(", ")}</span>,
    },
    {
      key: "lots",
      header: "Lots",
      align: "right",
      sortValue: (f) => lotCounts.get(f.id) ?? 0,
      cell: (f) => <span className="num font-medium">{num(lotCounts.get(f.id) ?? 0)}</span>,
    },
    {
      key: "kyc",
      header: "KYC",
      sortValue: (f) => f.kyc,
      cell: (f) => <StatusBadge status={f.kyc} />,
    },
  ];
}
