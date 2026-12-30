import { useMemo, useState } from "react";
import { Boxes, Snowflake, Thermometer } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Segmented,
  Sheet,
  StatTile,
  TextInput,
} from "../../components/ui";
import { crops, TODAY } from "../../data/mock";
import { cropImage, formatDate, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import type { InventoryItem } from "../../types";
import { Page } from "../shared/Page";

type InventoryView = "stored" | "checked_out" | "all";

export function StorageInventory() {
  const navigate = useNavigate();
  const { inventory, facilities, update, toast } = useStore();
  const [view, setView] = useState<InventoryView>("stored");
  const [query, setQuery] = useState("");
  const [checkoutId, setCheckoutId] = useState<string | null>(null);
  const [releasedQty, setReleasedQty] = useState("");
  const [error, setError] = useState("");

  const checkoutItem = inventory.find((item) => item.id === checkoutId) ?? null;

  const stored = inventory.filter((item) => item.status === "stored");
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return inventory
      .filter((item) => (view === "all" ? true : item.status === view))
      .filter((item) =>
        !needle
          ? true
          : `${item.id} ${item.lotId} ${item.owner} ${item.chamber} ${crops[item.crop].label}`
              .toLowerCase()
              .includes(needle),
      );
  }, [inventory, view, query]);

  const totalQty = stored.reduce((sum, item) => sum + item.qtyQuintal, 0);
  const chambersUsed = new Set(stored.map((item) => item.chamber)).size;
  const revenueRunRate = stored.reduce(
    (sum, item) =>
      sum +
      item.qtyQuintal *
        (facilities.find((facility) => facility.id === item.facilityId)?.ratePerQuintalMonth ?? 40),
    0,
  );

  const submitCheckout = () => {
    if (!checkoutItem) return;
    const qty = Number(releasedQty);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError("Enter released quantity above 0 qtl");
      return;
    }
    if (qty > checkoutItem.qtyQuintal) {
      setError(`Only ${formatQty(checkoutItem.qtyQuintal)} is stored under this record`);
      return;
    }
    if (qty === checkoutItem.qtyQuintal) {
      update("inventory", checkoutItem.id, {
        status: "checked_out",
        qtyQuintal: checkoutItem.qtyQuintal,
      });
    } else {
      update("inventory", checkoutItem.id, { qtyQuintal: checkoutItem.qtyQuintal - qty });
    }
    toast(`${formatQty(qty)} released from ${checkoutItem.chamber}`);
    setCheckoutId(null);
    setReleasedQty("");
    setError("");
  };

  const statusMeta: Record<
    InventoryItem["status"],
    { label: string; tone: "success" | "neutral" | "info" }
  > = {
    stored: { label: "In storage", tone: "success" },
    checked_out: { label: "Checked out", tone: "neutral" },
    released: { label: "Released", tone: "info" },
  };

  return (
    <Page
      title="Stored inventory"
      subtitle="Every lot currently in your chambers, with owner, storage age and condition."
      action={
        <Button size="sm" onClick={() => navigate("/storage/check-in")}>
          <Boxes className="h-4 w-4" /> Check-in produce
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Produce in storage"
          value={formatQty(totalQty)}
          hint={`${stored.length} active lots`}
          icon={<Boxes className="h-4 w-4" />}
        />
        <StatTile
          label="Chambers in use"
          value={String(chambersUsed)}
          hint="Across your facilities"
          tone="info"
          icon={<Snowflake className="h-4 w-4" />}
        />
        <StatTile
          label="Monthly run-rate"
          value={`₹${revenueRunRate.toLocaleString("en-IN")}`}
          hint="Storage rent at current rates"
          tone="accent"
        />
        <StatTile
          label="Checked out"
          value={String(inventory.filter((item) => item.status !== "stored").length)}
          hint="Completed storage"
          tone="success"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1">
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "stored", label: "In storage", count: stored.length },
              {
                value: "checked_out",
                label: "Checked out",
                count: inventory.filter((item) => item.status === "checked_out").length,
              },
              { value: "all", label: "All", count: inventory.length },
            ]}
          />
        </div>
        <div className="relative sm:w-72">
          <TextInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search lot, owner or chamber"
            aria-label="Search inventory"
            className="h-11 py-0"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Boxes className="h-5 w-5" />}
          title={view === "stored" ? "No produce in storage" : "Nothing matches"}
          body={
            view === "stored"
              ? "Approve a booking request or check in produce to start filling your chambers."
              : "Try a different search term or status tab."
          }
          action={
            view === "stored" ? (
              <Button size="sm" onClick={() => navigate("/storage/check-in")}>
                Check-in produce
              </Button>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setView("all");
                }}
              >
                Show all inventory
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {filtered.map((item) => (
            <Card key={item.id} className="flex flex-col gap-3 p-4">
              <div className="flex items-start gap-3">
                <img
                  src={cropImage(item.crop)}
                  alt={crops[item.crop].label}
                  className="h-12 w-12 shrink-0 rounded-2xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold">
                    {crops[item.crop].label} · {formatQty(item.qtyQuintal)}
                  </p>
                  <p className="tnum truncate text-[11.5px] text-muted">
                    {item.id} · lot {item.lotId} · {item.owner}
                  </p>
                </div>
                <Badge tone={statusMeta[item.status].tone}>{statusMeta[item.status].label}</Badge>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-2xl bg-surface2/70 p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                    Chamber
                  </p>
                  <p className="mt-0.5 truncate text-[12px] font-semibold">{item.chamber}</p>
                </div>
                <div className="rounded-2xl bg-surface2/70 p-2.5">
                  <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted">
                    <Thermometer className="h-3 w-3" /> Temp
                  </p>
                  <p className="tnum mt-0.5 text-[12px] font-semibold">{item.tempC}°C</p>
                </div>
                <div className="rounded-2xl bg-surface2/70 p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                    Days left
                  </p>
                  <p
                    className={`tnum mt-0.5 text-[12px] font-semibold ${item.daysLeft <= 10 ? "text-danger" : ""}`}
                  >
                    {item.status === "stored" ? `${item.daysLeft} days` : "—"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-3">
                <span className="tnum text-[11.5px] text-muted">
                  Stored since {formatDate(item.sinceDate)}
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/storage/inventory/${item.id}`)}
                  >
                    Details
                  </Button>
                  {item.status === "stored" ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setCheckoutId(item.id);
                        setReleasedQty(String(item.qtyQuintal));
                        setError("");
                      }}
                    >
                      Check out
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Sheet
        open={Boolean(checkoutItem)}
        onClose={() => setCheckoutId(null)}
        title={checkoutItem ? `Check out · ${checkoutItem.id}` : "Check out produce"}
        subtitle="Release part or all of the stored quantity. The chamber space becomes available."
      >
        {checkoutItem ? (
          <div className="flex flex-col gap-3.5">
            <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
              {crops[checkoutItem.crop].label} · {checkoutItem.owner} · {checkoutItem.chamber} ·
              stored {formatQty(checkoutItem.qtyQuintal)} since {formatDate(checkoutItem.sinceDate)}
            </p>
            <Field label="Quantity to release (qtl)" error={error}>
              <TextInput
                inputMode="decimal"
                value={releasedQty}
                onChange={(event) => {
                  setReleasedQty(event.target.value);
                  setError("");
                }}
              />
            </Field>
            <Button full size="lg" onClick={submitCheckout}>
              Release produce
            </Button>
          </div>
        ) : null}
      </Sheet>

      <p className="text-center text-[11px] text-muted">
        Inventory last reconciled {formatDate(TODAY)} · demo data only
      </p>
    </Page>
  );
}
