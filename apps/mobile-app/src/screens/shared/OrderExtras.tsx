import { CheckCircle2, ClipboardCheck, MapPin, PackageCheck, Truck } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Badge, Button, Card, EmptyState, Progress, Sheet, StatTile } from "../../components/ui";
import { crops } from "../../data/mock";
import { cn } from "../../lib/cn";
import { formatDate, formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import type { OrderStatus } from "../../types";
import { DetailSection, InfoGrid, Timeline } from "./Detail";
import { Page } from "./Page";

const orderTone: Record<OrderStatus, "warning" | "accent" | "success"> = {
  confirmed: "warning",
  in_transit: "accent",
  delivered: "success",
};

const orderLabel: Record<OrderStatus, string> = {
  confirmed: "Confirmed",
  in_transit: "In transit",
  delivered: "Delivered",
};

/* -------------------------------- Order tracking ------------------------------- */

export function OrderTrackingScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { orders, patch, toast } = useStore();
  const order = orders.find((item) => item.id === id);

  if (!order) {
    return (
      <Page title="Order not found" extraCrumbs={[{ label: "Orders", to: "/buyer/orders" }]}>
        <EmptyState
          icon={<Truck className="h-5 w-5" />}
          title="We couldn't find that order"
          body="The order may belong to a different workspace."
          action={
            <Button size="sm" onClick={() => navigate("/buyer/orders")}>
              Back to orders
            </Button>
          }
        />
      </Page>
    );
  }

  const confirmDelivery = () => {
    patch("orders", order.id, {
      status: "delivered",
      progress: 100,
      eta: "Delivered",
      steps: order.steps.map((step) => ({ ...step, done: true })),
    });
    toast(`Delivery confirmed for ${order.id}`);
  };

  return (
    <Page
      title={`Order tracking ${order.id}`}
      subtitle={`${crops[order.crop].label} · ${formatQty(order.qtyQuintal)} · ${order.buyerOrg}`}
      extraCrumbs={[
        { label: "Orders", to: "/buyer/orders" },
        { label: order.id },
        { label: "Tracking" },
      ]}
      action={<Badge tone={orderTone[order.status]}>{orderLabel[order.status]}</Badge>}
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Order value"
          value={formatINR(order.qtyQuintal * order.pricePerQuintal)}
          hint={`${formatINR(order.pricePerQuintal)}/qtl`}
        />
        <StatTile
          label="Quantity"
          value={formatQty(order.qtyQuintal)}
          hint={crops[order.crop].label}
          tone="info"
          icon={<PackageCheck className="h-4 w-4" />}
        />
        <StatTile
          label="Progress"
          value={`${order.progress}%`}
          hint={order.eta}
          tone="accent"
          icon={<Truck className="h-4 w-4" />}
        />
        <StatTile
          label="Seller"
          value={order.farmerName.split(" ")[0]}
          hint={order.farmerName}
          tone="success"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                Shipment progress
              </p>
              <p className="mt-1 text-[15px] font-bold">
                {order.farmerName} → {order.buyerOrg}
              </p>
              <p className="tnum mt-1 text-[12px] text-muted">{order.eta}</p>
            </div>
            <Badge tone={orderTone[order.status]}>{orderLabel[order.status]}</Badge>
          </div>

          <div className="mt-4">
            <Progress
              value={order.progress}
              tone={order.status === "delivered" ? "brand" : "accent"}
            />
          </div>

          <div className="mt-5 flex items-center gap-3 rounded-2xl bg-surface2/70 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface text-brand shadow-card dark:text-mintStrong">
              <MapPin className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold">Delivery point</p>
              <p className="text-[12px] text-muted">{order.buyerOrg} receiving bay, Agra</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {order.status !== "delivered" ? (
              <Button onClick={confirmDelivery}>
                <CheckCircle2 className="h-4 w-4" /> Confirm delivery
              </Button>
            ) : (
              <div className="flex items-center gap-2 rounded-2xl bg-success/10 px-4 py-2.5 text-[12.5px] font-semibold text-success">
                <CheckCircle2 className="h-4 w-4" /> Delivery confirmed and completed
              </div>
            )}
            <Button variant="outline" onClick={() => navigate("/buyer/deliveries")}>
              <ClipboardCheck className="h-4 w-4" /> Delivery confirmations
            </Button>
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <DetailSection title="Milestones">
            <Timeline steps={order.steps} />
          </DetailSection>
          <DetailSection title="Order info">
            <InfoGrid
              columns={1}
              items={[
                { label: "Order ID", value: order.id },
                {
                  label: "Produce",
                  value: `${crops[order.crop].label} · ${formatQty(order.qtyQuintal)}`,
                },
                { label: "Price", value: `${formatINR(order.pricePerQuintal)} / qtl` },
                { label: "Seller", value: order.farmerName },
                { label: "Buyer", value: order.buyerOrg },
              ]}
            />
          </DetailSection>
        </div>
      </div>
    </Page>
  );
}

/* ---------------------------- Delivery confirmations --------------------------- */

export function DeliveryConfirmationsScreen() {
  const navigate = useNavigate();
  const { orders, patch, toast } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [conditionOk, setConditionOk] = useState(false);

  const selected = orders.find((order) => order.id === selectedId) ?? null;
  const pending = orders.filter((order) => order.status !== "delivered");
  const delivered = orders.filter((order) => order.status === "delivered");

  const openConfirm = (id: string) => {
    setConditionOk(false);
    setSelectedId(id);
  };

  const confirm = () => {
    if (!selected) return;
    if (!conditionOk) {
      toast("Confirm produce was received in good condition first", "warning");
      return;
    }
    patch("orders", selected.id, {
      status: "delivered",
      progress: 100,
      eta: "Delivered",
      steps: selected.steps.map((step) => ({ ...step, done: true })),
    });
    toast(`Delivery confirmed for ${selected.id}`);
    setSelectedId(null);
  };

  return (
    <Page
      title="Delivery confirmations"
      subtitle="Confirm produce received against each order. Confirmation releases the simulated escrow payment to the seller."
    >
      <div className="grid grid-cols-3 gap-3">
        <StatTile
          label="Awaiting delivery"
          value={String(pending.length)}
          hint="Confirmed or in transit"
          tone="accent"
          icon={<Truck className="h-4 w-4" />}
        />
        <StatTile
          label="Delivered"
          value={String(delivered.length)}
          hint="Confirmed received"
          tone="success"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <StatTile label="Total orders" value={String(orders.length)} hint="All time in demo" />
      </div>

      <DetailSection title="Awaiting confirmation">
        {pending.length === 0 ? (
          <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
            No deliveries are pending confirmation right now.
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {pending.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/70 p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold">
                    {order.id} · {crops[order.crop].label} {formatQty(order.qtyQuintal)}
                  </p>
                  <p className="tnum text-[11.5px] text-muted">
                    {order.farmerName} → {order.buyerOrg} · {order.eta}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/buyer/orders/${order.id}`)}
                  >
                    View
                  </Button>
                  <Button size="sm" onClick={() => openConfirm(order.id)}>
                    Confirm delivery
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DetailSection>

      <DetailSection title="Delivery history">
        {delivered.length === 0 ? (
          <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
            Confirmed deliveries will be listed here.
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {delivered.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/70 p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold">
                    {order.id} · {crops[order.crop].label} {formatQty(order.qtyQuintal)}
                  </p>
                  <p className="text-[11.5px] text-muted">
                    {order.farmerName} · {formatINR(order.qtyQuintal * order.pricePerQuintal)}
                  </p>
                </div>
                <Badge tone="success">Delivered</Badge>
              </div>
            ))}
          </div>
        )}
      </DetailSection>

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Confirm delivery · ${selected.id}` : "Confirm delivery"}
        subtitle="Check the produce and confirm receipt. This simulates releasing escrow to the seller."
      >
        {selected ? (
          <div className="flex flex-col gap-4">
            <InfoGrid
              items={[
                {
                  label: "Produce",
                  value: `${crops[selected.crop].label} · ${formatQty(selected.qtyQuintal)}`,
                },
                { label: "Seller", value: selected.farmerName },
                {
                  label: "Order value",
                  value: formatINR(selected.qtyQuintal * selected.pricePerQuintal),
                },
                { label: "Expected", value: selected.eta || formatDate("2026-03-30") },
              ]}
            />
            <label
              className={cn(
                "flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-[12.5px] leading-relaxed",
                conditionOk ? "border-mintStrong bg-mint/50" : "border-line bg-surface2/50",
              )}
            >
              <input
                type="checkbox"
                checked={conditionOk}
                onChange={(event) => setConditionOk(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--brand))]"
              />
              <span>
                I confirm the produce was received in good condition, with quantity and grade
                matching the order.
              </span>
            </label>
            <div className="flex gap-2">
              <Button variant="outline" full onClick={() => setSelectedId(null)}>
                Cancel
              </Button>
              <Button full onClick={confirm}>
                Confirm delivery
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>
    </Page>
  );
}
