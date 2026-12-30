"use client";

import { CheckCircle2, ClipboardList, Eye, MapPinOff, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SummaryStrip } from "@/components/admin/directory";
import { useLookups } from "@/components/admin/lookups";
import { DefinitionGrid, SectionCard } from "@/components/admin/profile/profile-sections";
import { transportColumns, transportExportRow } from "@/components/admin/profile/tab-tables";
import { RouteTracker } from "@/components/admin/route-tracker";
import { useQueryParam } from "@/components/admin/use-query-param";
import { DataTable, type TableFilter } from "@/components/kit/data-table";
import { ConfirmDialog, Drawer } from "@/components/kit/overlays";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import { InfoNote, StatusBadge } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { Button } from "@/components/ui/button";
import type { Transport } from "@/lib/data";
import { formatDate, num } from "@/lib/format";

export default function TransportPage() {
  const router = useRouter();
  const { data, patch } = useAdmin();
  const lookups = useLookups(data);
  const [transportParam] = useQueryParam("t");
  const [orderParam] = useQueryParam("order");
  const [openId, setOpenId] = useState<string | null>(null);
  const [deliverId, setDeliverId] = useState<string | null>(null);

  useEffect(() => {
    if (transportParam) setOpenId(transportParam);
    else if (orderParam) {
      const match = data.transports.find((t) => t.orderId === orderParam);
      if (match) setOpenId(match.id);
    }
  }, [transportParam, orderParam, data.transports]);

  const selected = openId ? (data.transports.find((t) => t.id === openId) ?? null) : null;

  const active = data.transports.filter((t) => t.status !== "Delivered");
  const inTransit = data.transports.filter((t) => t.status === "In Transit");
  const delayed = data.transports.filter((t) => t.status === "Delayed");
  const delivered = data.transports.filter((t) => t.status === "Delivered");

  const filters: TableFilter<Transport>[] = [
    {
      id: "status",
      label: "Status",
      accessor: (t) => t.status,
      options: ["Assigned", "Picked Up", "In Transit", "Delivered", "Delayed"],
    },
    {
      id: "transporter",
      label: "Transporter",
      accessor: (t) => lookups.transporterName(t.transporterId),
    },
    {
      id: "region",
      label: "Destination state",
      accessor: (t) => t.delivery.split(", ").pop() ?? "",
    },
  ];

  const defaultRouteTracker = selected ?? active[0] ?? data.transports[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Transport management"
        description="Live consignment board — assignments, vehicle and driver allocation, route progress and delivery confirmation."
        meta={<DemoDataBadge />}
      />

      <SummaryStrip
        items={[
          {
            label: "Active consignments",
            value: num(active.length),
            tone: "info",
            hint: `${data.transports.length} total consignments`,
          },
          {
            label: "In transit now",
            value: num(inTransit.length),
            tone: "brand",
            hint: `${data.transports.filter((t) => t.status === "Picked Up").length} picked up, awaiting move`,
          },
          {
            label: "Delayed",
            value: num(delayed.length),
            tone: delayed.length > 0 ? "warning" : "brand",
            hint: "Breached the committed ETA window",
          },
          {
            label: "Delivered",
            value: num(delivered.length),
            tone: "brand",
            hint: `${Math.round((delivered.length / Math.max(1, data.transports.length)) * 100)}% on-time completion`,
          },
        ]}
      />

      <DataTable<Transport>
        rows={data.transports}
        columns={transportColumns(lookups)}
        getRowId={(t) => t.id}
        searchText={(t) =>
          `${t.id} ${t.orderId} ${lookups.transporterName(t.transporterId)} ${t.pickup} ${t.delivery} ${t.status}`
        }
        searchPlaceholder="Search consignment, order, route…"
        filters={filters}
        initialSort={{ key: "eta", dir: "asc" }}
        pageSize={8}
        onRowClick={(t) => setOpenId(t.id)}
        activeRowId={openId}
        exportFileName="cropnest-transport.csv"
        exportRows={(list) => list.map((t) => transportExportRow(t, lookups))}
        minWidthClass="min-w-[1040px]"
        rowActions={(t) => [
          { label: "View consignment", icon: <Eye />, onSelect: () => setOpenId(t.id) },
          {
            label: "Open order",
            icon: <ClipboardList />,
            onSelect: () => router.push(`/orders?order=${t.orderId}`),
          },
          {
            label: "View transporter",
            icon: <Truck />,
            onSelect: () => router.push(`/transporters/${t.transporterId}`),
          },
          {
            label: "Mark delivered",
            icon: <CheckCircle2 />,
            hidden: t.status === "Delivered",
            onSelect: () => setDeliverId(t.id),
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SectionCard
            title="Live route overview"
            description={
              defaultRouteTracker
                ? `${defaultRouteTracker.id} · Order ${defaultRouteTracker.orderId}`
                : "No consignment selected"
            }
          >
            {defaultRouteTracker ? (
              <RouteTracker
                transport={defaultRouteTracker}
                vehicle={lookups.vehicle(defaultRouteTracker.vehicleId)}
                driver={lookups.driver(defaultRouteTracker.driverId)}
              />
            ) : (
              <InfoNote tone="neutral" icon={<MapPinOff className="size-4" />}>
                Assign a consignment to see the route schematic.
              </InfoNote>
            )}
          </SectionCard>
        </div>
        <div>
          <SectionCard
            title="Exceptions to review"
            description="Delayed consignments needing an admin call"
          >
            {delayed.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">
                No delayed consignments. Every vehicle is inside its committed window.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {delayed.slice(0, 4).map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => setOpenId(t.id)}
                      className="w-full rounded-xl border border-warning/40 bg-warning-soft/60 px-3.5 py-3 text-left transition hover:border-warning"
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-foreground">
                          {t.id}
                        </span>
                        <StatusBadge status={t.status} />
                      </span>
                      <span className="mt-1 block truncate text-xs text-muted-foreground">
                        {t.pickup} → {t.delivery}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-warning-ink">
                        {t.lastCheckpoint}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>

      <Drawer
        open={selected !== null}
        onClose={() => setOpenId(null)}
        eyebrow="Consignment"
        title={selected ? `${selected.id}` : ""}
        description={selected ? `${selected.pickup} → ${selected.delivery}` : undefined}
        width="lg"
        footer={
          selected ? (
            <>
              <Button
                variant="outline"
                size="lg"
                onClick={() => router.push(`/orders?order=${selected.orderId}`)}
              >
                <ClipboardList className="size-4" />
                Open order
              </Button>
              {selected.status !== "Delivered" ? (
                <Button size="lg" onClick={() => setDeliverId(selected.id)}>
                  <CheckCircle2 className="size-4" />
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
              <StatusBadge status={selected.status} />
              <StatusBadge status={`${num(selected.distanceKm)} km`} tone="neutral" dot={false} />
              <StatusBadge status={`${selected.progress}% complete`} tone="info" dot={false} />
            </div>

            <RouteTracker
              transport={selected}
              vehicle={lookups.vehicle(selected.vehicleId)}
              driver={lookups.driver(selected.driverId)}
            />

            <SectionCard title="Assignment details" description="Who is moving what, and when">
              <DefinitionGrid
                items={[
                  {
                    label: "Order",
                    value: (
                      <Link
                        href={`/orders?order=${selected.orderId}`}
                        className="font-mono text-xs text-brand-ink hover:underline"
                      >
                        {selected.orderId}
                      </Link>
                    ),
                  },
                  {
                    label: "Transporter",
                    value: (
                      <Link
                        href={`/transporters/${selected.transporterId}`}
                        className="text-brand-ink hover:underline"
                      >
                        {lookups.transporterName(selected.transporterId)}
                      </Link>
                    ),
                  },
                  {
                    label: "Vehicle",
                    value: `${lookups.vehicle(selected.vehicleId)?.category ?? "—"} · ${lookups.vehicle(selected.vehicleId)?.regNo ?? "—"}`,
                  },
                  {
                    label: "Driver",
                    value: `${lookups.driver(selected.driverId)?.name ?? "—"} · ${lookups.driver(selected.driverId)?.phone ?? "—"}`,
                  },
                  { label: "Pickup", value: selected.pickup },
                  { label: "Delivery", value: selected.delivery },
                  { label: "Pickup date", value: formatDate(selected.pickupDate) },
                  { label: "Expected delivery", value: formatDate(selected.eta) },
                  { label: "Last checkpoint", value: selected.lastCheckpoint },
                  {
                    label: "Driver rating",
                    value: `${lookups.driver(selected.driverId)?.rating.toFixed(1) ?? "—"} ★`,
                  },
                ]}
              />
            </SectionCard>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={deliverId !== null}
        onClose={() => setDeliverId(null)}
        title={`Mark ${deliverId ?? ""} as delivered?`}
        description="Delivery is confirmed at the buyer's weighbridge and the linked order moves to Delivered. This cannot be undone from the demo."
        confirmLabel="Confirm delivery"
        onConfirm={() => {
          if (!deliverId) return;
          const transport = data.transports.find((t) => t.id === deliverId);
          if (!transport) return;
          patch(
            "transports",
            transport.id,
            {
              status: "Delivered",
              progress: 100,
              lastCheckpoint: "Arrived at buyer warehouse gate",
            },
            {
              message: `${transport.id} marked delivered`,
              audit: { action: "Marked consignment delivered", module: "Transport Management" },
            },
          );
          const order = data.orders.find((o) => o.id === transport.orderId);
          if (order && order.fulfilment !== "Delivered") {
            patch(
              "orders",
              order.id,
              { fulfilment: "Delivered" },
              {
                message: `Order ${order.id} marked delivered`,
                audit: { action: "Marked order delivered", module: "Orders" },
              },
            );
          }
          setDeliverId(null);
        }}
      />
    </div>
  );
}
