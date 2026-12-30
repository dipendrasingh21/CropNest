"use client";

import { Ban, Banknote, ClipboardList, Eye, Route, ShoppingBasket, Sprout } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SummaryStrip } from "@/components/admin/directory";
import { useLookups } from "@/components/admin/lookups";
import { DefinitionGrid, SectionCard, Timeline } from "@/components/admin/profile/profile-sections";
import { orderColumns, orderExportRow } from "@/components/admin/profile/tab-tables";
import { RouteTracker } from "@/components/admin/route-tracker";
import { useQueryParam } from "@/components/admin/use-query-param";
import { DataTable, type TableFilter } from "@/components/kit/data-table";
import { ConfirmDialog, Drawer } from "@/components/kit/overlays";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import { InfoNote, StatusBadge } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { Button } from "@/components/ui/button";
import type { Order } from "@/lib/data";
import { orderTimeline } from "@/lib/derive";
import { formatDate, inr, inrCompact, num } from "@/lib/format";

export default function OrdersPage() {
  const router = useRouter();
  const { data, patch } = useAdmin();
  const lookups = useLookups(data);
  const [orderParam] = useQueryParam("order");
  const [buyerParam] = useQueryParam("buyer");
  const [openId, setOpenId] = useState<string | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);

  useEffect(() => {
    if (orderParam) setOpenId(orderParam);
  }, [orderParam]);

  const buyerFilter = buyerParam ? data.buyers.find((b) => b.id === buyerParam) : undefined;
  const rows = buyerFilter ? data.orders.filter((o) => o.buyerId === buyerFilter.id) : data.orders;
  const selected = openId ? (data.orders.find((o) => o.id === openId) ?? null) : null;
  const selectedTransport = selected
    ? data.transports.find((t) => t.orderId === selected.id)
    : undefined;

  const paid = data.orders.filter((o) => o.payment === "Paid");
  const pendingPay = data.orders.filter((o) => o.payment === "Pending");
  const delivered = data.orders.filter((o) => o.fulfilment === "Delivered");

  const filters: TableFilter<Order>[] = [
    {
      id: "fulfilment",
      label: "Fulfilment",
      accessor: (o) => o.fulfilment,
      options: ["Processing", "Dispatched", "In Transit", "Delivered", "Cancelled"],
    },
    {
      id: "payment",
      label: "Payment",
      accessor: (o) => o.payment,
      options: ["Paid", "Pending", "Failed", "Refunded"],
    },
    { id: "crop", label: "Produce", accessor: (o) => o.crop },
  ];

  const steps = selected ? orderTimeline(selected) : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Order management"
        description="Central view of every trade on CropNest — buyer, seller, produce, payment state, fulfilment progress and linked transport."
        meta={<DemoDataBadge />}
      />

      <SummaryStrip
        items={[
          {
            label: "Total orders",
            value: num(data.orders.length),
            hint: `${inrCompact(data.orders.reduce((s, o) => s + o.value, 0))} gross order value`,
          },
          {
            label: "Paid orders",
            value: num(paid.length),
            tone: "brand",
            hint: `${inrCompact(paid.reduce((s, o) => s + o.value, 0))} settled in escrow`,
          },
          {
            label: "Payment pending",
            value: num(pendingPay.length),
            tone: pendingPay.length > 0 ? "warning" : "brand",
            hint: `${inrCompact(pendingPay.reduce((s, o) => s + o.value, 0))} awaiting confirmation`,
          },
          {
            label: "Delivered",
            value: num(delivered.length),
            tone: "info",
            hint: `${data.orders.filter((o) => o.fulfilment === "In Transit").length} in transit now`,
          },
        ]}
      />

      {buyerFilter ? (
        <InfoNote tone="brand" icon={<ShoppingBasket className="size-4" />}>
          Showing {rows.length} orders placed by{" "}
          <span className="font-semibold">{buyerFilter.company}</span>.{" "}
          <Link href="/orders" className="font-semibold underline underline-offset-2">
            Clear buyer filter
          </Link>
        </InfoNote>
      ) : null}

      <DataTable<Order>
        rows={rows}
        columns={orderColumns(lookups)}
        getRowId={(o) => o.id}
        searchText={(o) =>
          `${o.id} ${o.crop} ${lookups.buyerName(o.buyerId)} ${lookups.sellerName(o.sellerType, o.sellerId)} ${o.destination} ${o.payment} ${o.fulfilment}`
        }
        searchPlaceholder="Search order ID, buyer, produce…"
        filters={filters}
        initialSort={{ key: "value", dir: "desc" }}
        pageSize={9}
        onRowClick={(o) => setOpenId(o.id)}
        activeRowId={openId}
        exportFileName="cropnest-orders.csv"
        exportRows={(list) => list.map((o) => orderExportRow(o, lookups))}
        rowActions={(o) => [
          { label: "View order details", icon: <Eye />, onSelect: () => setOpenId(o.id) },
          {
            label: "View buyer",
            icon: <ShoppingBasket />,
            onSelect: () => router.push(`/buyers/${o.buyerId}`),
          },
          {
            label: "Open transport",
            icon: <Route />,
            hidden: !data.transports.some((t) => t.orderId === o.id),
            onSelect: () => router.push(`/transport?order=${o.id}`),
          },
          {
            label: "Cancel order",
            icon: <Ban />,
            tone: "danger",
            hidden: o.fulfilment === "Delivered" || o.fulfilment === "Cancelled",
            onSelect: () => setCancelId(o.id),
          },
        ]}
      />

      <Drawer
        open={selected !== null}
        onClose={() => setOpenId(null)}
        eyebrow="Order"
        title={selected ? `${selected.crop} · ${num(selected.qty)} qtl` : ""}
        description={selected ? `${selected.id} · placed ${formatDate(selected.date)}` : undefined}
        width="lg"
        footer={
          selected ? (
            <>
              {data.transports.find((t) => t.orderId === selected.id) ? (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() =>
                    router.push(
                      `/transport?t=${data.transports.find((t) => t.orderId === selected.id)?.id}`,
                    )
                  }
                >
                  <Route className="size-4" />
                  Track consignment
                </Button>
              ) : null}
              {selected.payment === "Pending" ? (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() =>
                    patch(
                      "orders",
                      selected.id,
                      { payment: "Paid" },
                      {
                        message: `Payment confirmed for ${selected.id}`,
                        audit: { action: "Confirmed order payment", module: "Orders" },
                      },
                    )
                  }
                >
                  <Banknote className="size-4" />
                  Confirm payment
                </Button>
              ) : null}
              {selected.fulfilment === "Dispatched" ? (
                <Button
                  size="lg"
                  onClick={() =>
                    patch(
                      "orders",
                      selected.id,
                      { fulfilment: "In Transit" },
                      {
                        message: `${selected.id} marked in transit`,
                        audit: { action: "Updated fulfilment", module: "Orders" },
                      },
                    )
                  }
                >
                  Mark in transit
                </Button>
              ) : null}
              {selected.fulfilment === "In Transit" ? (
                <Button
                  size="lg"
                  onClick={() =>
                    patch(
                      "orders",
                      selected.id,
                      {
                        fulfilment: "Delivered",
                        payment: selected.payment === "Pending" ? "Paid" : selected.payment,
                      },
                      {
                        message: `${selected.id} delivered and settlement released`,
                        audit: { action: "Marked order delivered", module: "Orders" },
                      },
                    )
                  }
                >
                  Mark delivered
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.fulfilment} />
              <StatusBadge status={selected.payment} />
              <StatusBadge status={selected.sellerType} tone="neutral" dot={false} />
            </div>

            <SectionCard title="Order details" description="Produce, pricing and settlement">
              <DefinitionGrid
                items={[
                  { label: "Order value", value: inr(selected.value) },
                  { label: "Quantity", value: `${num(selected.qty)} quintal` },
                  { label: "Rate", value: `${inr(selected.rate)} / qtl` },
                  { label: "Produce", value: selected.crop },
                  { label: "Destination", value: selected.destination },
                  { label: "Order date", value: formatDate(selected.date) },
                  { label: "Platform commission", value: inr(Math.round(selected.value * 0.025)) },
                  { label: "Seller payout", value: inr(Math.round(selected.value * 0.975)) },
                ]}
              />
            </SectionCard>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SectionCard title="Buyer" description="Purchasing organisation">
                <p className="text-[13px] font-semibold text-foreground">
                  <Link
                    href={`/buyers/${selected.buyerId}`}
                    className="text-brand-ink hover:underline"
                  >
                    {lookups.buyerName(selected.buyerId)}
                  </Link>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {lookups.buyer(selected.buyerId)?.contactPerson} ·{" "}
                  {lookups.buyer(selected.buyerId)?.phone}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {lookups.buyer(selected.buyerId)?.businessType} ·{" "}
                  {lookups.buyer(selected.buyerId)?.city}
                </p>
              </SectionCard>
              <SectionCard title="Seller" description="Farmer or FPO fulfilling the order">
                <p className="text-[13px] font-semibold text-foreground">
                  {selected.sellerType === "Farmer" ? (
                    <Link
                      href={`/farmers/${selected.sellerId}`}
                      className="inline-flex items-center gap-1.5 text-brand-ink hover:underline"
                    >
                      <Sprout className="size-3.5" />{" "}
                      {lookups.sellerName(selected.sellerType, selected.sellerId)}
                    </Link>
                  ) : (
                    <Link
                      href={`/fpos/${selected.sellerId}`}
                      className="text-brand-ink hover:underline"
                    >
                      {lookups.sellerName(selected.sellerType, selected.sellerId)}
                    </Link>
                  )}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Seller type: {selected.sellerType}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Settlement released after delivery confirmation
                </p>
              </SectionCard>
            </div>

            <SectionCard title="Order timeline" description="From placement to settlement release">
              <Timeline
                items={steps.map((s) => ({
                  title: s.label,
                  detail: s.hint,
                  at: `${selected.date}T${s.done ? "12:00" : "09:00"}:00+05:30`,
                  tone: s.done ? "success" : "neutral",
                }))}
              />
            </SectionCard>

            {selectedTransport ? (
              <SectionCard
                title="Associated transport"
                description={`${selectedTransport.id} · ${lookups.transporterName(selectedTransport.transporterId)}`}
              >
                <RouteTracker
                  transport={selectedTransport}
                  vehicle={lookups.vehicle(selectedTransport.vehicleId)}
                  driver={lookups.driver(selectedTransport.driverId)}
                />
              </SectionCard>
            ) : (
              <InfoNote tone="neutral" icon={<ClipboardList className="size-4" />}>
                No transport has been assigned to this order yet. Assign a vehicle from Transport
                Management.
              </InfoNote>
            )}
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={cancelId !== null}
        onClose={() => setCancelId(null)}
        title={`Cancel order ${cancelId ?? ""}?`}
        description="The buyer receives a refund to the original payment method and the produce lot returns to the marketplace."
        confirmLabel="Cancel order"
        tone="danger"
        requireReason
        reasonLabel="Cancellation reason"
        reasonPlaceholder="e.g. Buyer requested cancellation before dispatch due to a mandi price drop."
        onConfirm={(reason) => {
          if (!cancelId) return;
          patch(
            "orders",
            cancelId,
            { fulfilment: "Cancelled", payment: "Refunded" },
            {
              message: `Order ${cancelId} cancelled`,
              audit: { action: "Cancelled order", module: "Orders" },
            },
          );
          setCancelId(null);
          console.info("[v0] Order cancelled with reason:", cancelId, reason);
        }}
      />
    </div>
  );
}
