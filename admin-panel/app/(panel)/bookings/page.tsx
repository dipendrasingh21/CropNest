"use client";

import { Ban, CheckCircle2, Eye, PlayCircle, Warehouse } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SummaryStrip } from "@/components/admin/directory";
import { useLookups } from "@/components/admin/lookups";
import { bookingExportRow, bookingColumns } from "@/components/admin/profile/tab-tables";
import {
  DefinitionGrid,
  SectionCard,
  Timeline,
  type TimelineItem,
} from "@/components/admin/profile/profile-sections";
import { useQueryParam } from "@/components/admin/use-query-param";
import { DataTable, type TableFilter } from "@/components/kit/data-table";
import { ConfirmDialog, Drawer } from "@/components/kit/overlays";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import { InfoNote, ProgressBar, StatusBadge } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { Button } from "@/components/ui/button";
import type { Booking, BookingStatus } from "@/lib/data";
import { bookingProgress } from "@/lib/derive";
import { formatDate, inr, inrCompact, num } from "@/lib/format";
import { celebrate } from "@/lib/motion";

const NEXT_STATUS: Partial<
  Record<BookingStatus, { label: string; next: BookingStatus; icon: typeof PlayCircle }>
> = {
  Pending: { label: "Confirm booking", next: "Confirmed", icon: CheckCircle2 },
  Confirmed: { label: "Start storage", next: "Active", icon: PlayCircle },
  Active: { label: "Mark completed", next: "Completed", icon: CheckCircle2 },
};

export default function BookingsPage() {
  const router = useRouter();
  const { data, patch } = useAdmin();
  const lookups = useLookups(data);
  const [bookingParam] = useQueryParam("booking");
  const [statusParam] = useQueryParam("status");
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; kind: "advance" | "cancel" } | null>(null);

  useEffect(() => {
    if (bookingParam) setOpenId(bookingParam);
  }, [bookingParam]);

  const selected = openId ? (data.bookings.find((b) => b.id === openId) ?? null) : null;

  const count = (status: BookingStatus) => data.bookings.filter((b) => b.status === status).length;
  const bookedValue = data.bookings
    .filter((b) => b.status !== "Cancelled")
    .reduce((s, b) => s + b.amount, 0);

  const filters: TableFilter<Booking>[] = [
    {
      id: "status",
      label: "Status",
      accessor: (b) => b.status,
      options: ["Pending", "Confirmed", "Active", "Completed", "Cancelled"],
    },
    { id: "crop", label: "Crop", accessor: (b) => b.crop },
  ];

  const applyAdvance = (booking: Booking) => {
    const step = NEXT_STATUS[booking.status];
    if (!step) return;
    patch(
      "bookings",
      booking.id,
      { status: step.next },
      {
        message: `Booking ${booking.id} marked ${step.next.toLowerCase()}`,
        audit: { action: `Booking ${step.next.toLowerCase()}`, module: "Storage Bookings" },
      },
    );
    if (booking.status === "Pending" && step.next === "Confirmed") celebrate();
  };

  const timeline: TimelineItem[] = selected
    ? [
        ...(selected.status === "Completed"
          ? [
              {
                title: "Storage cycle completed",
                detail: `${selected.qty} qtl released from ${selected.chamber}`,
                at: `${selected.endDate}T10:00:00+05:30`,
                tone: "success" as const,
                badge: "Completed",
              },
            ]
          : []),
        ...(selected.status === "Active"
          ? [
              {
                title: "Storage started",
                detail: `Stock moved into ${selected.chamber} at ${lookups.facilityName(selected.facilityId)}`,
                at: `${selected.startDate}T09:00:00+05:30`,
                tone: "info" as const,
                badge: "Active",
              },
            ]
          : []),
        ...(selected.status === "Cancelled"
          ? [
              {
                title: "Booking cancelled",
                detail: "Capacity released back to the facility pool.",
                at: `${selected.createdAt}`,
                tone: "danger" as const,
                badge: "Cancelled",
              },
            ]
          : []),
        ...(selected.status === "Confirmed" ||
        selected.status === "Active" ||
        selected.status === "Completed"
          ? [
              {
                title: "Booking confirmed",
                detail: `Chamber ${selected.chamber} reserved after capacity and temperature check.`,
                at: `${selected.createdAt}T16:20:00+05:30`,
                tone: "success" as const,
                badge: "Confirmed",
              },
            ]
          : []),
        {
          title: "Booking requested",
          detail: `${selected.crop} · ${selected.qty} qtl for ${formatDate(selected.startDate)} → ${formatDate(selected.endDate)}`,
          at: `${selected.createdAt}T11:45:00+05:30`,
          tone: "neutral" as const,
        },
      ]
    : [];

  const nextStep = selected ? NEXT_STATUS[selected.status] : undefined;
  const canCancel = selected
    ? selected.status === "Pending" ||
      selected.status === "Confirmed" ||
      selected.status === "Active"
    : false;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Storage booking management"
        description="Cold storage reservations across the network — approvals, chamber allocation, storage period and contract value."
        meta={<DemoDataBadge />}
      />

      <SummaryStrip
        items={[
          {
            label: "Pending approval",
            value: num(count("Pending")),
            tone: count("Pending") > 0 ? "warning" : "brand",
            hint: "Awaiting capacity confirmation",
          },
          {
            label: "Active contracts",
            value: num(count("Active")),
            tone: "info",
            hint: `${count("Confirmed")} confirmed, starting soon`,
          },
          {
            label: "Completed cycles",
            value: num(count("Completed")),
            tone: "brand",
            hint: `${count("Cancelled")} cancelled`,
          },
          {
            label: "Contracted value",
            value: inrCompact(bookedValue),
            tone: "brand",
            hint: "Excluding cancelled bookings",
          },
        ]}
      />

      <DataTable<Booking>
        key={statusParam ?? "all"}
        rows={data.bookings}
        columns={bookingColumns(lookups)}
        getRowId={(b) => b.id}
        searchText={(b) =>
          `${b.id} ${b.crop} ${lookups.farmerName(b.farmerId)} ${lookups.facilityName(b.facilityId)} ${b.chamber} ${b.status}`
        }
        searchPlaceholder="Search booking ID, farmer, facility…"
        filters={filters}
        initialFilters={
          statusParam &&
          ["Pending", "Confirmed", "Active", "Completed", "Cancelled"].includes(statusParam)
            ? { status: statusParam }
            : undefined
        }
        initialSort={{ key: "period", dir: "desc" }}
        pageSize={9}
        onRowClick={(b) => setOpenId(b.id)}
        activeRowId={openId}
        exportFileName="cropnest-storage-bookings.csv"
        exportRows={(list) => list.map((b) => bookingExportRow(b, lookups))}
        rowActions={(b) => {
          const step = NEXT_STATUS[b.status];
          const StepIcon = step?.icon ?? CheckCircle2;
          return [
            { label: "View booking", icon: <Eye />, onSelect: () => setOpenId(b.id) },
            {
              label: step?.label ?? "Completed",
              icon: <StepIcon />,
              hidden: !step,
              onSelect: () => step && applyAdvance(b),
            },
            {
              label: "Cancel booking",
              icon: <Ban />,
              tone: "danger",
              hidden: !(
                b.status === "Pending" ||
                b.status === "Confirmed" ||
                b.status === "Active"
              ),
              onSelect: () => setConfirm({ id: b.id, kind: "cancel" }),
            },
            {
              label: "View facility",
              icon: <Warehouse />,
              onSelect: () =>
                router.push(
                  `/storage-owners/${lookups.facility(b.facilityId)?.ownerId}?tab=facilities`,
                ),
            },
          ];
        }}
      />

      <Drawer
        open={selected !== null}
        onClose={() => setOpenId(null)}
        eyebrow="Storage booking"
        title={selected ? `${selected.crop} · ${num(selected.qty)} qtl` : ""}
        description={
          selected ? `${selected.id} · requested ${formatDate(selected.createdAt)}` : undefined
        }
        width="lg"
        footer={
          selected ? (
            <>
              {canCancel ? (
                <Button
                  variant="outline"
                  size="lg"
                  className="text-danger-ink hover:bg-danger-soft"
                  onClick={() => setConfirm({ id: selected.id, kind: "cancel" })}
                >
                  <Ban className="size-4" />
                  Cancel booking
                </Button>
              ) : null}
              {nextStep ? (
                <Button size="lg" onClick={() => setConfirm({ id: selected.id, kind: "advance" })}>
                  <nextStep.icon className="size-4" />
                  {nextStep.label}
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
              <StatusBadge status={`${selected.qty} qtl`} tone="neutral" dot={false} />
            </div>

            <div>
              <div className="mb-2 flex items-baseline justify-between text-xs">
                <span className="font-medium text-muted-foreground">Storage period progress</span>
                <span className="num font-semibold text-foreground">
                  {bookingProgress(selected)}%
                </span>
              </div>
              <ProgressBar
                value={bookingProgress(selected)}
                tone={selected.status === "Cancelled" ? "danger" : "brand"}
                label="Storage period progress"
              />
              <p className="num mt-2 text-xs text-muted-foreground">
                {formatDate(selected.startDate)} → {formatDate(selected.endDate)}
              </p>
            </div>

            <SectionCard
              title="Booking details"
              description="Allocation, parties and contract value"
            >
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
                    label: "Produce lot",
                    value: (
                      <Link
                        href={`/produce-lots?lot=${selected.lotId}`}
                        className="font-mono text-xs text-brand-ink hover:underline"
                      >
                        {selected.lotId}
                      </Link>
                    ),
                  },
                  { label: "Storage facility", value: lookups.facilityName(selected.facilityId) },
                  { label: "Chamber", value: selected.chamber },
                  { label: "Crop", value: selected.crop },
                  { label: "Quantity", value: `${num(selected.qty)} quintal` },
                  { label: "Booking amount", value: inr(selected.amount) },
                  {
                    label: "Facility city",
                    value: `${lookups.facility(selected.facilityId)?.city ?? "—"}, ${lookups.facility(selected.facilityId)?.state ?? ""}`,
                  },
                ]}
              />
            </SectionCard>

            <SectionCard title="Status history" description="Booking lifecycle and approvals">
              <Timeline items={timeline} />
            </SectionCard>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={
          confirm?.kind === "cancel"
            ? `Cancel booking ${confirm.id}?`
            : `${confirm ? (NEXT_STATUS[data.bookings.find((b) => b.id === confirm.id)?.status ?? "Pending"]?.label ?? "Update booking") : ""}?`
        }
        description={
          confirm?.kind === "cancel"
            ? "The reserved chamber capacity is released immediately and the farmer is notified."
            : "The farmer and storage owner are notified and the booking status changes right away."
        }
        confirmLabel={confirm?.kind === "cancel" ? "Cancel booking" : "Confirm update"}
        tone={confirm?.kind === "cancel" ? "danger" : "default"}
        requireReason={confirm?.kind === "cancel"}
        reasonLabel="Cancellation reason"
        reasonPlaceholder="e.g. Farmer withdrew the lot for a direct local sale."
        onConfirm={(reason) => {
          if (!confirm) return;
          const booking = data.bookings.find((b) => b.id === confirm.id);
          if (!booking) return;
          if (confirm.kind === "cancel") {
            patch(
              "bookings",
              booking.id,
              { status: "Cancelled" },
              {
                message: `Booking ${booking.id} cancelled`,
                audit: { action: "Cancelled booking", module: "Storage Bookings" },
              },
            );
          } else {
            applyAdvance(booking);
          }
          setConfirm(null);
        }}
      />

      {statusParam === "Pending" ? (
        <InfoNote tone="brand">
          Pre-filtered to bookings awaiting approval. Clear the status filter to see the full list.
        </InfoNote>
      ) : null}
    </div>
  );
}
