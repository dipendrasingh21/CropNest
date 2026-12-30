import { useMemo, useState } from "react";
import { ClipboardList, Download, MessageSquare, PackageCheck, Truck } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Progress,
  ScreenHeader,
  Segmented,
  type BadgeTone,
} from "../components/ui";
import { cropImage, formatINR, formatQty } from "../lib/format";
import { useStore } from "../store/store";
import type { OrderStatus } from "../types";

const statusMeta: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  confirmed: { label: "Confirmed", tone: "accent" },
  in_transit: { label: "In transit", tone: "info" },
  delivered: { label: "Delivered", tone: "success" },
};

type OrderFilter = "all" | OrderStatus;

export function OrdersScreen() {
  const { orders, role } = useStore();
  const [filter, setFilter] = useState<OrderFilter>("all");

  const filtered = useMemo(
    () => orders.filter((order) => filter === "all" || order.status === filter),
    [orders, filter],
  );

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-[22px] font-bold tracking-tight">Orders</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Purchase orders with escrow (simulated) and live status
        </p>
      </div>

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All", count: orders.length },
          { value: "confirmed", label: "Confirmed" },
          { value: "in_transit", label: "In transit" },
          { value: "delivered", label: "Delivered" },
        ]}
      />

      {filtered.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={<ClipboardList className="h-5 w-5" />}
            title="No orders here"
            body="Orders appear once a bid is accepted. Try another filter to see the rest."
            action={
              <Button size="sm" variant="secondary" onClick={() => setFilter("all")}>
                Show all orders
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {filtered.map((order) => {
            const meta = statusMeta[order.status];
            const total = order.qtyQuintal * order.pricePerQuintal;
            return (
              <Link
                key={order.id}
                to={`/${role}/orders/${order.id}`}
                className="block rounded-card border border-line/70 bg-surface p-3.5 shadow-card transition active:scale-[0.99]"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={cropImage(order.crop)}
                    alt={order.crop}
                    className="h-14 w-14 shrink-0 rounded-2xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[14px] font-bold capitalize">
                        {order.crop} · {order.id}
                      </p>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>
                    <p className="tnum mt-1 text-[12px] font-medium text-muted">
                      {formatQty(order.qtyQuintal)} · {formatINR(order.pricePerQuintal)}/qtl
                    </p>
                    <p className="tnum mt-0.5 text-[12px] font-bold">{formatINR(total)}</p>
                  </div>
                </div>
                <div className="mt-3">
                  <Progress value={order.progress} />
                  <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-muted">
                    <span className="truncate">{order.buyerOrg}</span>
                    <span className="flex shrink-0 items-center gap-1">
                      <Truck className="h-3 w-3" /> {order.eta}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function OrderDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { orders, role } = useStore();
  const order = orders.find((item) => item.id === id);

  if (!order) {
    return (
      <div>
        <ScreenHeader title="Order not found" />
        <EmptyState
          icon={<ClipboardList className="h-5 w-5" />}
          title="We couldn't find that order"
          body="It may have been removed in a demo reset. Head back to your orders list."
          action={
            <Button size="sm" onClick={() => navigate(`/${role}/orders`)}>
              View orders
            </Button>
          }
        />
      </div>
    );
  }

  const meta = statusMeta[order.status];
  const total = order.qtyQuintal * order.pricePerQuintal;
  const otherParty = role === "buyer" ? order.farmerName : order.buyerOrg;

  return (
    <div>
      <ScreenHeader title={`Order ${order.id}`} subtitle={order.eta} />

      <div className="relative overflow-hidden rounded-card shadow-card">
        <img src={cropImage(order.crop)} alt={order.crop} className="h-36 w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2 text-white">
          <div>
            <p className="text-[16px] font-bold capitalize">{order.crop}</p>
            <p className="text-[12px] text-white/85">{otherParty}</p>
          </div>
          <Badge tone={meta.tone} className="bg-surface/95">
            {meta.label}
          </Badge>
        </div>
      </div>

      <Card className="mt-3">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
              Quantity
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">{formatQty(order.qtyQuintal)}</p>
          </div>
          <div className="border-x border-line">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">Rate</p>
            <p className="tnum mt-1 text-[15px] font-bold">{formatINR(order.pricePerQuintal)}</p>
          </div>
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">Total</p>
            <p className="tnum mt-1 text-[15px] font-bold">{formatINR(total)}</p>
          </div>
        </div>
        <div className="mt-4">
          <Progress value={order.progress} />
          <p className="mt-2 text-[11.5px] font-medium text-muted">
            {order.progress}% complete · escrow release is simulated
          </p>
        </div>
      </Card>

      <Card className="mt-3">
        <div className="flex items-center gap-2">
          <PackageCheck className="h-4 w-4 text-brand dark:text-mintStrong" />
          <h2 className="text-[14px] font-bold">Order timeline</h2>
        </div>
        <ol className="mt-4 flex flex-col gap-4">
          {order.steps.map((step, index) => (
            <li key={step.label} className="relative flex gap-3">
              {index < order.steps.length - 1 ? (
                <span
                  className={`absolute left-[11px] top-6 h-[calc(100%+0.35rem)] w-px ${
                    step.done ? "bg-brand/35" : "bg-line"
                  }`}
                />
              ) : null}
              <span
                className={`relative z-10 mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-bold ${
                  step.done ? "bg-brand text-brandInk" : "border border-line bg-surface2 text-muted"
                }`}
              >
                {index + 1}
              </span>
              <div className="min-w-0 flex-1 pb-0.5">
                <p className={`text-[13px] font-semibold ${step.done ? "text-ink" : "text-muted"}`}>
                  {step.label}
                </p>
                <p className="mt-0.5 text-[11.5px] text-muted">{step.note}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <div className="mt-4 flex flex-col gap-2.5">
        <Button
          full
          onClick={() =>
            navigate(
              role === "buyer" ? `/${role}/orders/${order.id}/tracking` : `/${role}/transport`,
            )
          }
        >
          <Truck className="h-4 w-4" /> {role === "buyer" ? "Track shipment" : "Manage transport"}
        </Button>
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="outline" onClick={() => navigate(`/${role}/invoices`)}>
            <Download className="h-4 w-4" /> Invoice
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              navigate(
                role === "buyer"
                  ? "/buyer/negotiations"
                  : role === "fpo"
                    ? "/fpo/negotiations"
                    : "/farmer/bids",
              )
            }
          >
            <MessageSquare className="h-4 w-4" /> {role === "farmer" ? "View bids" : "Negotiations"}
          </Button>
        </div>
      </div>
    </div>
  );
}
