"use client";

import { BadgeCheck, Eye, Sprout, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SummaryStrip } from "@/components/admin/directory";
import { useLookups } from "@/components/admin/lookups";
import {
  DefinitionGrid,
  SectionCard,
  Timeline,
  type TimelineItem,
} from "@/components/admin/profile/profile-sections";
import { lotExportRow } from "@/components/admin/profile/tab-tables";
import { useQueryParam } from "@/components/admin/use-query-param";
import { DataTable, type Column, type TableFilter } from "@/components/kit/data-table";
import { ConfirmDialog, Drawer } from "@/components/kit/overlays";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import { InfoNote, StatusBadge } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { Button } from "@/components/ui/button";
import { CROP_CATEGORIES, type ProduceLot } from "@/lib/data";
import { formatDate, inr, inrCompact, num } from "@/lib/format";
import { categoryIcon } from "@/lib/ui";

const LOT_STATUSES = [
  "Created",
  "Verified",
  "Available",
  "Reserved",
  "Stored",
  "Sold",
  "Completed",
];

export default function ProduceLotsPage() {
  const router = useRouter();
  const { data, patch } = useAdmin();
  const lookups = useLookups(data);
  const [lotParam] = useQueryParam("lot");
  const [farmerParam] = useQueryParam("farmer");
  const [openId, setOpenId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);

  useEffect(() => {
    if (lotParam) setOpenId(lotParam);
  }, [lotParam]);

  const farmer = farmerParam ? data.farmers.find((f) => f.id === farmerParam) : undefined;
  const rows = farmer ? data.lots.filter((l) => l.farmerId === farmer.id) : data.lots;
  const selected = openId ? (data.lots.find((l) => l.id === openId) ?? null) : null;

  const pending = data.lots.filter((l) => l.verification === "Pending").length;
  const stored = data.lots.filter((l) => l.status === "Stored").length;
  const available = data.lots.filter((l) => l.status === "Available").length;
  const totalQty = data.lots.reduce((s, l) => s + l.qty, 0);

  const columns: Column<ProduceLot>[] = [
    {
      key: "lot",
      header: "Produce lot",
      sortValue: (l) => l.id,
      cell: (l) => {
        const Icon = categoryIcon(l.category);
        return (
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand-ink">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate font-medium text-foreground">{l.crop}</p>
              <p className="font-mono text-[11px] text-muted-foreground">{l.id}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: "farmer",
      header: "Farmer",
      sortValue: (l) => lookups.farmerName(l.farmerId),
      cell: (l) => {
        const f = lookups.farmer(l.farmerId);
        return (
          <div className="leading-tight">
            <Link
              href={`/farmers/${l.farmerId}`}
              onClick={(e) => e.stopPropagation()}
              className="font-medium text-foreground hover:text-brand-ink hover:underline"
            >
              {lookups.farmerName(l.farmerId)}
            </Link>
            <p className="text-[11px] text-muted-foreground">
              {f?.village}, {f?.district}
            </p>
          </div>
        );
      },
      className: "hidden md:table-cell",
    },
    {
      key: "category",
      header: "Category",
      sortValue: (l) => l.category,
      cell: (l) => <StatusBadge status={l.category} tone="info" dot={false} />,
    },
    {
      key: "qty",
      header: "Quantity",
      align: "right",
      sortValue: (l) => l.qty,
      cell: (l) => (
        <div className="leading-tight">
          <p className="num font-medium">{num(l.qty)} qtl</p>
          <p className="text-[11px] text-muted-foreground">
            Grade {l.grade} · {l.moisture}% moisture
          </p>
        </div>
      ),
    },
    {
      key: "harvest",
      header: "Harvested",
      sortValue: (l) => l.harvestDate,
      cell: (l) => <span className="num text-muted-foreground">{formatDate(l.harvestDate)}</span>,
      className: "hidden lg:table-cell",
    },
    {
      key: "price",
      header: "Expected price",
      align: "right",
      sortValue: (l) => l.expectedPrice,
      cell: (l) => <span className="num font-medium">{inr(l.expectedPrice)}</span>,
    },
    {
      key: "status",
      header: "Status",
      sortValue: (l) => l.status,
      cell: (l) => <StatusBadge status={l.status} />,
    },
    {
      key: "verification",
      header: "Verification",
      sortValue: (l) => l.verification,
      cell: (l) => <StatusBadge status={l.verification} />,
      className: "hidden xl:table-cell",
    },
  ];

  const filters: TableFilter<ProduceLot>[] = [
    { id: "status", label: "Status", accessor: (l) => l.status, options: LOT_STATUSES },
    {
      id: "category",
      label: "Category",
      accessor: (l) => l.category,
      options: [...CROP_CATEGORIES],
    },
    {
      id: "verification",
      label: "Verification",
      accessor: (l) => l.verification,
      options: ["Verified", "Pending", "Rejected"],
    },
  ];

  const approve = (lot: ProduceLot) => {
    patch(
      "lots",
      lot.id,
      { verification: "Verified", status: lot.status === "Created" ? "Verified" : lot.status },
      {
        message: `${lot.id} quality verified`,
        audit: { action: "Verified produce lot", module: "Produce Lots" },
      },
    );
  };

  const lotBookings = selected ? data.bookings.filter((b) => b.lotId === selected.id) : [];
  const lotOrders = selected
    ? data.orders
        .filter((o) => o.sellerId === selected.farmerId && o.crop === selected.crop)
        .slice(0, 3)
    : [];

  const movement: TimelineItem[] = selected
    ? [
        ...lotBookings.map((b) => ({
          title: `Storage booking ${b.id} — ${b.status}`,
          detail: `${lookups.facilityName(b.facilityId)} · ${b.chamber} · ${formatDate(b.startDate)} → ${formatDate(b.endDate)}`,
          at: `${b.createdAt}`,
          tone: "info" as const,
          badge: b.status,
        })),
        ...lotOrders.map((o) => ({
          title: `Order ${o.id} — ${o.fulfilment}`,
          detail: `${lookups.buyerName(o.buyerId)} · ${num(o.qty)} qtl · ${inr(o.value)}`,
          at: `${o.date}T12:00:00+05:30`,
          tone: "success" as const,
          badge: o.payment,
        })),
        {
          title:
            selected.verification === "Verified"
              ? "Quality verification completed"
              : "Quality verification pending",
          detail:
            selected.verification === "Verified"
              ? `Grade ${selected.grade} confirmed · ${selected.moisture}% moisture`
              : "Sample awaiting lab and field officer review.",
          at: `${selected.createdAt}T15:00:00+05:30`,
          tone: selected.verification === "Verified" ? ("success" as const) : ("warning" as const),
          badge: selected.verification,
        },
        {
          title: "Lot created by farmer",
          detail: `${num(selected.qty)} qtl of ${selected.crop} harvested ${formatDate(selected.harvestDate)}`,
          at: `${selected.createdAt}T09:30:00+05:30`,
          tone: "neutral" as const,
        },
      ]
    : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Produce lot management"
        description="Every lot listed on CropNest — quality grading, moisture readings, verification state, storage linkage and sale movement."
        meta={<DemoDataBadge />}
      />

      <SummaryStrip
        items={[
          {
            label: "Total produce lots",
            value: num(data.lots.length),
            hint: `${inrCompact(totalQty * 1800)} indicative value`,
          },
          {
            label: "Available to buy",
            value: num(available),
            tone: "brand",
            hint: "Verified and listed for buyers",
          },
          {
            label: "In storage",
            value: num(stored),
            tone: "info",
            hint: "Held in verified facilities",
          },
          {
            label: "Awaiting verification",
            value: num(pending),
            tone: pending > 0 ? "warning" : "brand",
            hint: "Quality sample review pending",
          },
        ]}
      />

      {farmer ? (
        <InfoNote tone="brand" icon={<Sprout className="size-4" />}>
          Showing {rows.length} lots for <span className="font-semibold">{farmer.name}</span> (
          {farmer.id}).{" "}
          <Link href="/produce-lots" className="font-semibold underline underline-offset-2">
            Clear farmer filter
          </Link>
        </InfoNote>
      ) : null}

      <DataTable<ProduceLot>
        rows={rows}
        columns={columns}
        getRowId={(l) => l.id}
        searchText={(l) =>
          `${l.id} ${l.crop} ${l.category} ${lookups.farmerName(l.farmerId)} ${l.status} ${l.verification}`
        }
        searchPlaceholder="Search lot ID, crop, farmer…"
        filters={filters}
        initialSort={{ key: "lot", dir: "desc" }}
        pageSize={9}
        onRowClick={(l) => setOpenId(l.id)}
        activeRowId={openId}
        exportFileName="cropnest-produce-lots.csv"
        exportRows={(list) => list.map((l) => lotExportRow(l, lookups))}
        rowActions={(l) => [
          { label: "View lot details", icon: <Eye />, onSelect: () => setOpenId(l.id) },
          {
            label: "Approve verification",
            icon: <BadgeCheck />,
            hidden: l.verification === "Verified",
            onSelect: () => approve(l),
          },
          {
            label: "Reject verification",
            icon: <XCircle />,
            tone: "danger",
            hidden: l.verification === "Verified" || l.verification === "Rejected",
            onSelect: () => setRejectId(l.id),
          },
          {
            label: "View farmer profile",
            icon: <Sprout />,
            onSelect: () => router.push(`/farmers/${l.farmerId}`),
          },
        ]}
        emptyState={
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-foreground">No produce lots match</p>
            <p className="mx-auto mt-1 max-w-sm text-[13px] text-muted-foreground">
              Try a different crop or clear the status and category filters.
            </p>
          </div>
        }
      />

      <Drawer
        open={selected !== null}
        onClose={() => setOpenId(null)}
        eyebrow="Produce lot"
        title={selected ? `${selected.crop} · ${num(selected.qty)} qtl` : ""}
        description={
          selected
            ? `${selected.id} · listed ${formatDate(selected.createdAt)} by ${lookups.farmerName(selected.farmerId)}`
            : undefined
        }
        width="lg"
        footer={
          selected ? (
            <>
              <Button
                variant="outline"
                size="lg"
                onClick={() => router.push(`/farmers/${selected.farmerId}`)}
              >
                <Sprout className="size-4" />
                Farmer profile
              </Button>
              {selected.verification !== "Rejected" ? (
                <Button
                  variant="outline"
                  size="lg"
                  className="text-danger-ink hover:bg-danger-soft"
                  onClick={() => setRejectId(selected.id)}
                >
                  <XCircle className="size-4" />
                  Reject verification
                </Button>
              ) : null}
              {selected.verification !== "Verified" ? (
                <Button size="lg" onClick={() => approve(selected)}>
                  <BadgeCheck className="size-4" />
                  Approve quality
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.status} />
              <StatusBadge status={selected.verification} />
              <StatusBadge status={selected.category} tone="info" dot={false} />
              <StatusBadge status={`Grade ${selected.grade}`} tone="neutral" dot={false} />
            </div>

            <SectionCard title="Lot details" description="Quality, pricing and origin">
              <DefinitionGrid
                items={[
                  {
                    label: "Farmer",
                    value: (
                      <Link
                        href={`/farmers/${selected.farmerId}`}
                        className="text-brand-ink hover:underline"
                      >
                        {lookups.farmerName(selected.farmerId)}
                      </Link>
                    ),
                  },
                  {
                    label: "Location",
                    value: `${lookups.farmer(selected.farmerId)?.village ?? "—"}, ${lookups.farmer(selected.farmerId)?.district ?? "—"}`,
                  },
                  { label: "Crop category", value: selected.category },
                  { label: "Quantity", value: `${num(selected.qty)} quintal` },
                  { label: "Quality grade", value: `Grade ${selected.grade}` },
                  { label: "Moisture", value: `${selected.moisture}%` },
                  { label: "Harvest date", value: formatDate(selected.harvestDate) },
                  { label: "Expected price", value: `${inr(selected.expectedPrice)} / qtl` },
                  { label: "Indicative value", value: inr(selected.expectedPrice * selected.qty) },
                  {
                    label: "Storage facility",
                    value: selected.facilityId
                      ? lookups.facilityName(selected.facilityId)
                      : "Not in storage",
                  },
                ]}
              />
            </SectionCard>

            {lotBookings.length > 0 ? (
              <SectionCard
                title="Associated bookings"
                description="Storage contracts linked to this lot"
              >
                <ul className="divide-y divide-border">
                  {lotBookings.map((b) => (
                    <li
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0"
                    >
                      <div>
                        <p className="font-mono text-xs font-medium text-foreground">{b.id}</p>
                        <p className="text-xs text-muted-foreground">
                          {lookups.facilityName(b.facilityId)} · {b.chamber} ·{" "}
                          {formatDate(b.startDate)} → {formatDate(b.endDate)}
                        </p>
                      </div>
                      <StatusBadge status={b.status} />
                    </li>
                  ))}
                </ul>
              </SectionCard>
            ) : null}

            <SectionCard
              title="Lot movement"
              description="From listing to verification, storage and sale"
            >
              <Timeline items={movement} />
            </SectionCard>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={rejectId !== null}
        onClose={() => setRejectId(null)}
        title={`Reject quality verification for ${rejectId ?? ""}?`}
        description="The lot will be hidden from buyers and the farmer must re-submit a fresh quality sample."
        confirmLabel="Reject verification"
        tone="danger"
        requireReason
        reasonLabel="Rejection reason"
        reasonPlaceholder="e.g. Moisture above the permitted 14% limit for safe storage."
        onConfirm={(reason) => {
          if (!rejectId) return;
          patch(
            "lots",
            rejectId,
            { verification: "Rejected", status: "Created" },
            {
              message: `${rejectId} verification rejected`,
              audit: { action: "Rejected produce lot", module: "Produce Lots" },
            },
          );
          setRejectId(null);
        }}
      />
    </div>
  );
}
