import { BarChart3, LayoutGrid, Snowflake, Warehouse, Wrench } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { GradeDonut, TrendBars } from "../../components/charts";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Progress,
  Sheet,
  StatTile,
  TextInput,
} from "../../components/ui";
import { cropKeys, crops } from "../../data/mock";
import { downloadCsv } from "../../lib/csv";
import { formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import type { StorageFacility, WarehouseSlot } from "../../types";
import { DataTable, type DataColumn } from "../shared/DataTable";
import { DetailSection, InfoGrid } from "../shared/Detail";
import { FormFields, useForm, type FormField } from "../shared/Form";
import { Page } from "../shared/Page";
import { PageSkeleton, useLoading } from "../shared/Skeletons";

const tempRanges = ["2–4°C", "2–6°C", "18–24°C", "16–22°C"];
const cropOptions = cropKeys.map((key) => ({ value: key, label: crops[key].label }));
const slotTone: Record<WarehouseSlot["status"], "success" | "brand" | "warning"> = {
  available: "success",
  occupied: "brand",
  maintenance: "warning",
};
const slotLabel: Record<WarehouseSlot["status"], string> = {
  available: "Available",
  occupied: "Occupied",
  maintenance: "Maintenance",
};

function occupancyPct(total: number, available: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round(((total - available) / total) * 100)));
}

function tempFromRange(range: string): number {
  const match = range.match(/(\d+)/);
  return match ? Number(match[1]) : 3;
}

/* --------------------------------- Facility form -------------------------------- */

function facilityFields(includeChambers: boolean): FormField[] {
  const fields: FormField[] = [
    {
      name: "name",
      label: "Facility name",
      required: true,
      span: 2,
      placeholder: "e.g. Mathura Cold Chain Hub",
    },
    { name: "address", label: "Address", required: true, span: 2, placeholder: "Street, landmark" },
    { name: "district", label: "District", required: true, placeholder: "e.g. Mathura, UP" },
    {
      name: "tempRange",
      label: "Temperature range",
      type: "select",
      required: true,
      options: tempRanges.map((item) => ({ value: item, label: item })),
    },
    {
      name: "totalQuintal",
      label: "Total capacity (qtl)",
      type: "number",
      required: true,
      min: 1,
      placeholder: "e.g. 3000",
    },
    {
      name: "ratePerQuintalMonth",
      label: "Rate (₹ / qtl / month)",
      type: "number",
      required: true,
      min: 1,
      placeholder: "e.g. 45",
    },
    {
      name: "primaryCrop",
      label: "Primary crop stored",
      type: "select",
      required: true,
      options: cropOptions,
    },
  ];
  if (includeChambers) {
    fields.push({
      name: "chambers",
      label: "Number of chambers",
      type: "number",
      required: true,
      min: 1,
      max: 8,
      span: 2,
      placeholder: "e.g. 2",
    });
  }
  return fields;
}

export function AddFacilityScreen() {
  const navigate = useNavigate();
  const { facilities, create, makeId, toast } = useStore();
  const fields = useMemo(() => facilityFields(true), []);
  const form = useForm(
    {
      name: "",
      address: "",
      district: "Mathura, UP",
      tempRange: "2–4°C",
      totalQuintal: "",
      ratePerQuintalMonth: "45",
      primaryCrop: "potato",
      chambers: "2",
    },
    fields,
  );

  const submit = () => {
    if (!form.validate()) return;
    const total = Number(form.values.totalQuintal);
    const chamberCount = Math.max(1, Math.min(8, Math.round(Number(form.values.chambers))));
    const perChamber = Math.max(1, Math.round(total / chamberCount));
    const tempC = tempFromRange(form.values.tempRange);
    const isCold = form.values.tempRange.includes("2");
    const id = makeId(
      "F",
      facilities.map((item) => item.id),
    );
    const facility: StorageFacility = {
      id,
      name: form.values.name.trim(),
      address: form.values.address.trim(),
      district: form.values.district.trim(),
      distanceKm: 0,
      tempRange: form.values.tempRange,
      availableQuintal: total,
      totalQuintal: total,
      ratePerQuintalMonth: Number(form.values.ratePerQuintalMonth),
      rating: 4.5,
      crops: [form.values.primaryCrop as StorageFacility["crops"][number]],
      mine: true,
      chambers: Array.from({ length: chamberCount }, (_, index) => ({
        id: `${id}-C${index + 1}`,
        name: `Chamber ${index + 1} · ${isCold ? "Cold" : "Ambient"}`,
        tempC,
        occupiedQuintal: 0,
        capacityQuintal:
          index === chamberCount - 1 ? total - perChamber * (chamberCount - 1) : perChamber,
      })),
    };
    create("facilities", facility);
    toast(`${facility.name} added to your facilities`);
    navigate(`/storage/facilities/${facility.id}`);
  };

  return (
    <Page
      title="Add storage facility"
      subtitle="List a cold storage or warehouse with capacity, temperature range and chambers."
      extraCrumbs={[{ label: "Facilities", to: "/storage/facilities" }, { label: "Add facility" }]}
    >
      <Card className="p-5">
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <FormFields
            fields={fields}
            values={form.values}
            errors={form.errors}
            onChange={form.setValue}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg">
              Add facility
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => navigate("/storage/facilities")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}

export function EditFacilityScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { facilities, update, toast } = useStore();
  const facility = facilities.find((item) => item.id === id);
  const fields = useMemo(() => facilityFields(false), []);
  const form = useForm(
    {
      name: facility?.name ?? "",
      address: facility?.address ?? "",
      district: facility?.district ?? "",
      tempRange: facility?.tempRange ?? "2–4°C",
      totalQuintal: facility ? String(facility.totalQuintal) : "",
      ratePerQuintalMonth: facility ? String(facility.ratePerQuintalMonth) : "",
      primaryCrop: facility?.crops[0] ?? "potato",
    },
    fields,
  );

  if (!facility) {
    return (
      <Page
        title="Facility not found"
        extraCrumbs={[{ label: "Facilities", to: "/storage/facilities" }]}
      >
        <EmptyState
          icon={<Warehouse className="h-5 w-5" />}
          title="We couldn't find that facility"
          body="It may have been removed from your workspace."
          action={
            <Button size="sm" onClick={() => navigate("/storage/facilities")}>
              Back to facilities
            </Button>
          }
        />
      </Page>
    );
  }

  const submit = () => {
    if (!form.validate()) return;
    const newTotal = Number(form.values.totalQuintal);
    const occupied = facility.totalQuintal - facility.availableQuintal;
    update("facilities", facility.id, {
      name: form.values.name.trim(),
      address: form.values.address.trim(),
      district: form.values.district.trim(),
      tempRange: form.values.tempRange,
      totalQuintal: newTotal,
      availableQuintal: Math.max(0, newTotal - occupied),
      ratePerQuintalMonth: Number(form.values.ratePerQuintalMonth),
      crops: [form.values.primaryCrop as StorageFacility["crops"][number]],
    });
    toast(`${form.values.name.trim()} updated`);
    navigate(`/storage/facilities/${facility.id}`);
  };

  return (
    <Page
      title={`Edit facility · ${facility.name}`}
      subtitle="Update address, temperature range, capacity or storage rate."
      extraCrumbs={[
        { label: "Facilities", to: "/storage/facilities" },
        { label: facility.name, to: `/storage/facilities/${facility.id}` },
        { label: "Edit" },
      ]}
    >
      <Card className="p-5">
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <FormFields
            fields={fields}
            values={form.values}
            errors={form.errors}
            onChange={form.setValue}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg">
              Save facility changes
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => navigate(`/storage/facilities/${facility.id}`)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}

/* -------------------------------- Facility details ------------------------------- */

export function StorageFacilityDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { facilities, inventory, warehouseSlots } = useStore();
  const facility = facilities.find((item) => item.id === id);

  if (!facility) {
    return (
      <Page
        title="Facility not found"
        extraCrumbs={[{ label: "Facilities", to: "/storage/facilities" }]}
      >
        <EmptyState
          icon={<Warehouse className="h-5 w-5" />}
          title="We couldn't find that facility"
          body="It may have been removed from your workspace."
          action={
            <Button size="sm" onClick={() => navigate("/storage/facilities")}>
              Back to facilities
            </Button>
          }
        />
      </Page>
    );
  }

  const usedPct = occupancyPct(facility.totalQuintal, facility.availableQuintal);
  const facilityInventory = inventory.filter(
    (item) => item.facilityId === facility.id && item.status === "stored",
  );
  const slots = warehouseSlots.filter((slot) => slot.facilityId === facility.id);
  const occupiedQtl = facility.totalQuintal - facility.availableQuintal;

  return (
    <Page
      title={facility.name}
      subtitle={`${facility.address}, ${facility.district} · ${facility.tempRange}`}
      extraCrumbs={[{ label: "Facilities", to: "/storage/facilities" }, { label: facility.name }]}
      action={
        <>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate(`/storage/facilities/${facility.id}/layout`)}
          >
            <LayoutGrid className="h-4 w-4" /> Warehouse layout
          </Button>
          <Button size="sm" onClick={() => navigate(`/storage/facilities/${facility.id}/edit`)}>
            Edit facility
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Total capacity"
          value={formatQty(facility.totalQuintal)}
          hint={`${facility.chambers.length} chambers`}
          icon={<Warehouse className="h-4 w-4" />}
        />
        <StatTile
          label="Occupied"
          value={formatQty(occupiedQtl)}
          hint={`${usedPct}% utilization`}
          tone="accent"
        />
        <StatTile
          label="Available"
          value={formatQty(facility.availableQuintal)}
          hint="Free capacity"
          tone="success"
        />
        <StatTile
          label="Rate"
          value={`${formatINR(facility.ratePerQuintalMonth)}/qtl`}
          hint="Per month"
          tone="info"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="flex flex-col gap-4">
          <DetailSection title="Chambers">
            <div className="flex flex-col gap-3">
              {facility.chambers.map((chamber) => {
                const pct = Math.round((chamber.occupiedQuintal / chamber.capacityQuintal) * 100);
                return (
                  <div key={chamber.id} className="rounded-2xl border border-line/70 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold">{chamber.name}</p>
                      <div className="flex gap-2">
                        <Badge tone="neutral">{chamber.tempC}°C</Badge>
                        <Badge tone={pct >= 90 ? "danger" : pct >= 60 ? "accent" : "success"}>
                          {pct}% full
                        </Badge>
                      </div>
                    </div>
                    <div className="mt-2">
                      <Progress value={pct} tone={pct >= 90 ? "accent" : "brand"} />
                    </div>
                    <p className="tnum mt-1.5 text-[11.5px] text-muted">
                      {formatQty(chamber.occupiedQuintal)} of {formatQty(chamber.capacityQuintal)} ·{" "}
                      {formatQty(chamber.capacityQuintal - chamber.occupiedQuintal)} free
                    </p>
                  </div>
                );
              })}
            </div>
          </DetailSection>

          <DetailSection
            title={`Stored inventory (${facilityInventory.length})`}
            action={
              <button
                type="button"
                onClick={() => navigate("/storage/inventory")}
                className="text-[12px] font-semibold text-brand dark:text-mintStrong"
              >
                View all
              </button>
            }
          >
            {facilityInventory.length === 0 ? (
              <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
                No produce currently stored at this facility. Approve bookings or check in produce
                to fill it.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {facilityInventory.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line/70 p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold">
                        {crops[item.crop].label} · {formatQty(item.qtyQuintal)}
                      </p>
                      <p className="tnum text-[11px] text-muted">
                        {item.id} · {item.owner} · {item.chamber}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/storage/inventory/${item.id}`)}
                    >
                      Details
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </DetailSection>
        </div>

        <div className="flex flex-col gap-4">
          <DetailSection title="Facility profile">
            <InfoGrid
              columns={1}
              items={[
                { label: "Address", value: `${facility.address}, ${facility.district}` },
                { label: "Temperature range", value: facility.tempRange },
                {
                  label: "Crops accepted",
                  value: facility.crops.map((crop) => crops[crop].label).join(", "),
                },
                { label: "Rating", value: `${facility.rating.toFixed(1)} / 5` },
                { label: "Facility ID", value: facility.id },
                { label: "Slots configured", value: String(slots.length) },
              ]}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => navigate("/storage/slots")}>
                Manage slots
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate("/storage/capacity")}>
                Capacity
              </Button>
            </div>
          </DetailSection>
        </div>
      </div>
    </Page>
  );
}

/* ------------------------------- Warehouse layout ------------------------------ */

export function WarehouseLayoutScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { facilities, warehouseSlots, create, update, toast } = useStore();
  const facility = facilities.find((item) => item.id === id);
  const [chamber, setChamber] = useState<string>("");
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

  if (!facility) {
    return (
      <Page
        title="Facility not found"
        extraCrumbs={[{ label: "Facilities", to: "/storage/facilities" }]}
      >
        <EmptyState
          icon={<Warehouse className="h-5 w-5" />}
          title="We couldn't find that facility"
          body="Pick another facility to view its warehouse layout."
          action={
            <Button size="sm" onClick={() => navigate("/storage/facilities")}>
              Back to facilities
            </Button>
          }
        />
      </Page>
    );
  }

  const slots = warehouseSlots.filter((slot) => slot.facilityId === facility.id);
  const chamberNames = facility.chambers.map((item) => item.name);
  const activeChamber =
    chamber && chamberNames.includes(chamber) ? chamber : (chamberNames[0] ?? "");
  const chamberSlots = slots.filter((slot) => slot.chamber === activeChamber);
  const selectedSlot = slots.find((slot) => slot.id === selectedSlotId) ?? null;

  const generateSlots = () => {
    facility.chambers.forEach((item, chamberIndex) => {
      const halves = 2;
      for (let index = 0; index < halves; index += 1) {
        const slotId = `${facility.id}-${item.id}-${index + 1}`;
        const slot: WarehouseSlot = {
          id: slotId,
          facilityId: facility.id,
          chamber: item.name,
          code: `${String.fromCharCode(65 + chamberIndex)}${index + 1}`,
          capacityQuintal: Math.round(item.capacityQuintal / halves),
          occupiedQuintal: 0,
          status: "available",
          tempC: item.tempC,
        };
        if (!warehouseSlots.some((existing) => existing.id === slotId))
          create("warehouseSlots", slot);
      }
    });
    toast("Slot layout generated for all chambers");
  };

  return (
    <Page
      title="Warehouse layout"
      subtitle={`${facility.name} · ${facility.chambers.length} chambers · click a slot to manage it`}
      extraCrumbs={[
        { label: "Facilities", to: "/storage/facilities" },
        { label: facility.name, to: `/storage/facilities/${facility.id}` },
        { label: "Layout" },
      ]}
      action={
        <Button
          size="sm"
          variant="outline"
          onClick={() => navigate(`/storage/facilities/${facility.id}`)}
        >
          Facility details
        </Button>
      }
    >
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {facility.chambers.map((item) => {
          const active = activeChamber === item.name;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setChamber(item.name)}
              aria-pressed={active}
              className={`shrink-0 rounded-2xl border px-4 py-2.5 text-left transition ${
                active ? "border-brand bg-mint" : "border-line bg-surface hover:bg-surface2"
              }`}
            >
              <p className="text-[12.5px] font-bold">{item.name}</p>
              <p className="tnum text-[11px] text-muted">
                {formatQty(item.occupiedQuintal)} / {formatQty(item.capacityQuintal)} · {item.tempC}
                °C
              </p>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-semibold text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-md bg-brand" /> Occupied
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-md border-2 border-mintStrong bg-surface" /> Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-md bg-accent" /> Maintenance
        </span>
      </div>

      {slots.length === 0 ? (
        <EmptyState
          icon={<LayoutGrid className="h-5 w-5" />}
          title="No slots configured yet"
          body="Generate a slot layout for each chamber to visualise occupancy and manage individual storage slots."
          action={
            <Button size="sm" onClick={generateSlots}>
              Generate slots
            </Button>
          }
        />
      ) : chamberSlots.length === 0 ? (
        <EmptyState
          icon={<LayoutGrid className="h-5 w-5" />}
          title="No slots in this chamber"
          body="Generate slots for the facility to configure storage positions in every chamber."
          action={
            <Button size="sm" onClick={generateSlots}>
              Generate slots
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {chamberSlots.map((slot) => {
            const pct =
              slot.capacityQuintal > 0
                ? Math.round((slot.occupiedQuintal / slot.capacityQuintal) * 100)
                : 0;
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => setSelectedSlotId(slot.id)}
                className={`flex flex-col gap-2 rounded-2xl border p-3.5 text-left transition hover:shadow-card active:scale-[0.99] ${
                  slot.status === "occupied"
                    ? "border-brand bg-mint/60"
                    : slot.status === "maintenance"
                      ? "border-accent/50 bg-accentSoft"
                      : "border-mintStrong bg-surface"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="tnum text-[15px] font-extrabold tracking-tight">
                    {slot.code}
                  </span>
                  <Badge tone={slotTone[slot.status]}>{slotLabel[slot.status]}</Badge>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-muted">Capacity</p>
                    <p className="tnum text-[12.5px] font-bold">
                      {formatQty(slot.capacityQuintal)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-muted">Filled</p>
                    <p className="tnum text-[12.5px] font-bold">{pct}%</p>
                  </div>
                </div>
                <Progress value={pct} tone={slot.status === "maintenance" ? "accent" : "brand"} />
                <p className="truncate text-[11px] text-muted">
                  {slot.status === "occupied" && slot.crop
                    ? crops[slot.crop].label
                    : slotLabel[slot.status]}{" "}
                  · {slot.tempC}°C
                </p>
              </button>
            );
          })}
        </div>
      )}

      <Sheet
        open={Boolean(selectedSlot)}
        onClose={() => setSelectedSlotId(null)}
        title={selectedSlot ? `Slot ${selectedSlot.code}` : "Slot"}
        subtitle={selectedSlot ? `${facility.name} · ${selectedSlot.chamber}` : undefined}
      >
        {selectedSlot ? (
          <div className="flex flex-col gap-4">
            <InfoGrid
              items={[
                {
                  label: "Status",
                  value: (
                    <Badge tone={slotTone[selectedSlot.status]}>
                      {slotLabel[selectedSlot.status]}
                    </Badge>
                  ),
                },
                { label: "Capacity", value: formatQty(selectedSlot.capacityQuintal) },
                { label: "Occupied", value: formatQty(selectedSlot.occupiedQuintal) },
                {
                  label: "Produce",
                  value: selectedSlot.crop ? crops[selectedSlot.crop].label : "—",
                },
                { label: "Temperature", value: `${selectedSlot.tempC}°C` },
                { label: "Slot ID", value: selectedSlot.id },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={selectedSlot.status === "available" ? "primary" : "outline"}
                disabled={selectedSlot.status === "available"}
                onClick={() => {
                  update("warehouseSlots", selectedSlot.id, {
                    status: "available",
                    occupiedQuintal: 0,
                    crop: undefined,
                  });
                  toast(`Slot ${selectedSlot.code} marked as available`, "info");
                }}
              >
                Make available
              </Button>
              <Button
                size="sm"
                variant={selectedSlot.status === "maintenance" ? "primary" : "outline"}
                disabled={selectedSlot.status === "maintenance"}
                onClick={() => {
                  update("warehouseSlots", selectedSlot.id, {
                    status: "maintenance",
                    occupiedQuintal: 0,
                    crop: undefined,
                  });
                  toast(`Slot ${selectedSlot.code} sent to maintenance`, "info");
                }}
              >
                <Wrench className="h-3.5 w-3.5" /> Mark maintenance
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate("/storage/check-in")}>
                Check in produce
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>
    </Page>
  );
}

/* ----------------------------- Capacity management ----------------------------- */

export function CapacityManagementScreen() {
  const navigate = useNavigate();
  const { facilities, inventory, update, toast } = useStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [total, setTotal] = useState("");
  const [rate, setRate] = useState("");
  const [error, setError] = useState("");

  const editing = facilities.find((item) => item.id === editingId) ?? null;
  const totalCapacity = facilities.reduce((sum, item) => sum + item.totalQuintal, 0);
  const totalAvailable = facilities.reduce((sum, item) => sum + item.availableQuintal, 0);
  const stored = inventory
    .filter((item) => item.status === "stored")
    .reduce((sum, item) => sum + item.qtyQuintal, 0);

  const openEdit = (facility: StorageFacility) => {
    setEditingId(facility.id);
    setTotal(String(facility.totalQuintal));
    setRate(String(facility.ratePerQuintalMonth));
    setError("");
  };

  const save = () => {
    if (!editing) return;
    const totalValue = Number(total);
    const rateValue = Number(rate);
    if (!Number.isFinite(totalValue) || totalValue < 1) {
      setError("Total capacity must be at least 1 qtl");
      return;
    }
    if (!Number.isFinite(rateValue) || rateValue < 1) {
      setError("Rate must be at least ₹1 per qtl per month");
      return;
    }
    const occupied = editing.totalQuintal - editing.availableQuintal;
    if (totalValue < occupied) {
      setError(`Cannot set capacity below current occupancy (${formatQty(occupied)})`);
      return;
    }
    update("facilities", editing.id, {
      totalQuintal: totalValue,
      availableQuintal: totalValue - occupied,
      ratePerQuintalMonth: rateValue,
    });
    toast(`${editing.name} capacity updated`);
    setEditingId(null);
  };

  return (
    <Page
      title="Storage capacity management"
      subtitle="Review and adjust total capacity and storage rates for each of your facilities."
      action={
        <Button size="sm" variant="outline" onClick={() => navigate("/storage/capacity/available")}>
          Available capacity
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Total capacity"
          value={formatQty(totalCapacity)}
          hint={`${facilities.length} facilities`}
          icon={<Warehouse className="h-4 w-4" />}
        />
        <StatTile
          label="Occupied"
          value={formatQty(totalCapacity - totalAvailable)}
          hint={`${occupancyPct(totalCapacity, totalAvailable)}% utilized`}
          tone="accent"
        />
        <StatTile
          label="Available"
          value={formatQty(totalAvailable)}
          hint="Ready to book"
          tone="success"
        />
        <StatTile
          label="Inventory booked"
          value={formatQty(stored)}
          hint="Currently in chambers"
          tone="info"
        />
      </div>

      <div className="flex flex-col gap-3">
        {facilities.map((facility) => {
          const pct = occupancyPct(facility.totalQuintal, facility.availableQuintal);
          return (
            <Card key={facility.id} className="p-4 lg:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
                    <Snowflake className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-bold">{facility.name}</p>
                    <p className="text-[11.5px] text-muted">
                      {facility.district} · {facility.chambers.length} chambers ·{" "}
                      {facility.tempRange}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={facility.availableQuintal === 0 ? "danger" : "success"}>
                    {facility.availableQuintal === 0
                      ? "Full"
                      : `${formatQty(facility.availableQuintal)} free`}
                  </Badge>
                  <Button size="sm" variant="outline" onClick={() => openEdit(facility)}>
                    Update capacity
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate(`/storage/facilities/${facility.id}`)}
                  >
                    View
                  </Button>
                </div>
              </div>
              <div className="mt-3">
                <div className="mb-1.5 flex items-center justify-between text-[11.5px] text-muted">
                  <span>
                    {formatQty(facility.totalQuintal - facility.availableQuintal)} of{" "}
                    {formatQty(facility.totalQuintal)} occupied
                  </span>
                  <span className="tnum font-semibold text-ink">{pct}%</span>
                </div>
                <Progress value={pct} tone={pct >= 85 ? "accent" : "brand"} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {facility.chambers.map((chamber) => {
                  const chamberPct = Math.round(
                    (chamber.occupiedQuintal / chamber.capacityQuintal) * 100,
                  );
                  return (
                    <div key={chamber.id} className="rounded-2xl bg-surface2/70 p-2.5">
                      <p className="truncate text-[11.5px] font-semibold">{chamber.name}</p>
                      <p className="tnum text-[11px] text-muted">
                        {formatQty(chamber.occupiedQuintal)} / {formatQty(chamber.capacityQuintal)}{" "}
                        · {chamberPct}%
                      </p>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>

      <Sheet
        open={Boolean(editing)}
        onClose={() => setEditingId(null)}
        title={editing ? `Update capacity · ${editing.name}` : "Update capacity"}
        subtitle="Capacity cannot be reduced below produce currently in storage."
      >
        {editing ? (
          <div className="flex flex-col gap-3.5">
            <Field label="Total capacity (qtl)">
              <TextInput
                inputMode="numeric"
                value={total}
                onChange={(event) => setTotal(event.target.value)}
              />
            </Field>
            <Field label="Rate (₹ / qtl / month)">
              <TextInput
                inputMode="numeric"
                value={rate}
                onChange={(event) => setRate(event.target.value)}
              />
            </Field>
            {error ? (
              <p
                role="alert"
                className="rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12.5px] font-medium text-danger"
              >
                {error}
              </p>
            ) : null}
            <Button full size="lg" onClick={save}>
              Save capacity
            </Button>
          </div>
        ) : null}
      </Sheet>
    </Page>
  );
}

/* ------------------------------- Available capacity ----------------------------- */

export function AvailableCapacityScreen() {
  const navigate = useNavigate();
  const { facilities, warehouseSlots, update, inventory, toast } = useStore();
  const [facilityFilter, setFacilityFilter] = useState("all");

  const freeSlots = warehouseSlots
    .filter((slot) => slot.status === "available")
    .filter((slot) => facilityFilter === "all" || slot.facilityId === facilityFilter);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = warehouseSlots.find((slot) => slot.id === selectedId) ?? null;

  const facilityName = (facilityId: string) =>
    facilities.find((item) => item.id === facilityId)?.name ?? facilityId;
  const totalFreeByFacility = facilities.reduce((sum, item) => sum + item.availableQuintal, 0);
  const freeSlotCapacity = warehouseSlots
    .filter((slot) => slot.status === "available")
    .reduce((sum, slot) => sum + slot.capacityQuintal, 0);
  const inStorage = inventory
    .filter((item) => item.status === "stored")
    .reduce((sum, item) => sum + item.qtyQuintal, 0);

  return (
    <Page
      title="Available capacity"
      subtitle="Free space across your chambers and the individual slots ready for new bookings."
      action={
        <Button size="sm" variant="outline" onClick={() => navigate("/storage/capacity")}>
          Capacity management
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Free capacity"
          value={formatQty(totalFreeByFacility)}
          hint="All facilities"
          tone="success"
        />
        <StatTile
          label="Available slots"
          value={String(warehouseSlots.filter((slot) => slot.status === "available").length)}
          hint={`${formatQty(freeSlotCapacity)} slot capacity`}
          tone="info"
        />
        <StatTile
          label="Produce stored"
          value={formatQty(inStorage)}
          hint="Current inventory"
          tone="accent"
        />
        <StatTile
          label="Chambers"
          value={String(facilities.reduce((sum, item) => sum + item.chambers.length, 0))}
          hint="Across facilities"
        />
      </div>

      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <button
          type="button"
          onClick={() => setFacilityFilter("all")}
          className={`shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-semibold transition ${
            facilityFilter === "all"
              ? "border-brand bg-brand text-brandInk"
              : "border-line bg-surface text-muted"
          }`}
        >
          All facilities
        </button>
        {facilities.map((facility) => (
          <button
            key={facility.id}
            type="button"
            onClick={() => setFacilityFilter(facility.id)}
            className={`shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-semibold transition ${
              facilityFilter === facility.id
                ? "border-brand bg-brand text-brandInk"
                : "border-line bg-surface text-muted"
            }`}
          >
            {facility.name}
          </button>
        ))}
      </div>

      {freeSlots.length === 0 ? (
        <EmptyState
          icon={<Warehouse className="h-5 w-5" />}
          title="No open slots in this view"
          body="All configured slots are occupied or under maintenance. Free a slot from slot management or increase capacity."
          action={
            <Button size="sm" onClick={() => navigate("/storage/slots")}>
              Manage slots
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {freeSlots.map((slot) => (
            <Card key={slot.id} className="flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[14px] font-bold">
                    Slot {slot.code} · {facilityName(slot.facilityId)}
                  </p>
                  <p className="text-[11.5px] text-muted">{slot.chamber}</p>
                </div>
                <Badge tone="success">Available</Badge>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-surface2/70 p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                    Capacity
                  </p>
                  <p className="tnum mt-0.5 text-[13px] font-bold">
                    {formatQty(slot.capacityQuintal)}
                  </p>
                </div>
                <div className="rounded-2xl bg-surface2/70 p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                    Temp
                  </p>
                  <p className="tnum mt-0.5 text-[13px] font-bold">{slot.tempC}°C</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/60 pt-3">
                <Button size="sm" variant="outline" onClick={() => setSelectedId(slot.id)}>
                  Slot details
                </Button>
                <Button size="sm" variant="secondary" onClick={() => navigate("/storage/check-in")}>
                  Check in produce
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Slot ${selected.code}` : "Slot"}
      >
        {selected ? (
          <div className="flex flex-col gap-4">
            <InfoGrid
              items={[
                { label: "Facility", value: facilityName(selected.facilityId) },
                { label: "Chamber", value: selected.chamber },
                { label: "Capacity", value: formatQty(selected.capacityQuintal) },
                { label: "Temperature", value: `${selected.tempC}°C` },
                { label: "Status", value: slotLabel[selected.status] },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => {
                  update("warehouseSlots", selected.id, {
                    status: "occupied",
                    occupiedQuintal: selected.capacityQuintal,
                    crop: "potato",
                  });
                  toast(`Slot ${selected.code} held for an incoming lot`);
                  setSelectedId(null);
                }}
              >
                Hold slot for booking
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  update("warehouseSlots", selected.id, { status: "maintenance" });
                  toast(`Slot ${selected.code} blocked for maintenance`, "info");
                  setSelectedId(null);
                }}
              >
                <Wrench className="h-3.5 w-3.5" /> Block for maintenance
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>
    </Page>
  );
}

/* ------------------------------ Occupancy analytics ---------------------------- */

export function OccupancyAnalyticsScreen() {
  const navigate = useNavigate();
  const { facilities, warehouseSlots } = useStore();
  const loading = useLoading();

  const totalCapacity = facilities.reduce((sum, item) => sum + item.totalQuintal, 0);
  const totalAvailable = facilities.reduce((sum, item) => sum + item.availableQuintal, 0);
  const overall = occupancyPct(totalCapacity, totalAvailable);

  const chamberRows = useMemo(
    () =>
      facilities.flatMap((facility) =>
        facility.chambers.map((chamber) => ({
          id: `${facility.id}-${chamber.id}`,
          facility: facility.name,
          chamber: chamber.name,
          capacity: chamber.capacityQuintal,
          occupied: chamber.occupiedQuintal,
          pct: Math.round((chamber.occupiedQuintal / chamber.capacityQuintal) * 100),
          tempC: chamber.tempC,
        })),
      ),
    [facilities],
  );

  const facilityShare = facilities.map((facility) => ({
    grade: facility.name.split(" ")[0],
    value: occupancyPct(facility.totalQuintal, facility.availableQuintal),
  }));

  const trend = [
    { month: "Oct", value: Math.max(20, overall - 18) },
    { month: "Nov", value: Math.max(20, overall - 14) },
    { month: "Dec", value: Math.max(20, overall - 16) },
    { month: "Jan", value: Math.max(20, overall - 8) },
    { month: "Feb", value: Math.max(20, overall - 5) },
    { month: "Mar", value: overall },
  ];

  const bestChamber = chamberRows.reduce(
    (top, row) => (!top || row.pct > top.pct ? row : top),
    chamberRows[0],
  );
  const emptySlots = warehouseSlots.filter((slot) => slot.status === "available").length;
  const alerts = warehouseSlots.filter((slot) => slot.status === "maintenance").length;

  const columns: DataColumn<(typeof chamberRows)[number]>[] = [
    {
      key: "chamber",
      header: "Chamber",
      primary: true,
      render: (row) => (
        <div>
          <p className="text-[13px] font-semibold">{row.chamber}</p>
          <p className="text-[11px] text-muted">{row.facility}</p>
        </div>
      ),
      sortValue: (row) => row.chamber,
    },
    {
      key: "capacity",
      header: "Capacity",
      render: (row) => <span className="tnum">{formatQty(row.capacity)}</span>,
      sortValue: (row) => row.capacity,
    },
    {
      key: "occupied",
      header: "Occupied",
      render: (row) => <span className="tnum">{formatQty(row.occupied)}</span>,
      sortValue: (row) => row.occupied,
    },
    {
      key: "pct",
      header: "Utilization",
      render: (row) => (
        <div className="min-w-[90px]">
          <p className="tnum text-[12px] font-semibold">{row.pct}%</p>
          <div className="mt-1">
            <Progress value={row.pct} tone={row.pct >= 85 ? "accent" : "brand"} />
          </div>
        </div>
      ),
      sortValue: (row) => row.pct,
    },
    {
      key: "tempC",
      header: "Temp",
      render: (row) => <span className="tnum">{row.tempC}°C</span>,
      sortValue: (row) => row.tempC,
    },
  ];

  return (
    <Page
      title="Occupancy analytics"
      subtitle="Utilization across facilities and chambers, with occupancy trend over the season."
      action={
        <Button
          size="sm"
          variant="outline"
          disabled={chamberRows.length === 0}
          onClick={() =>
            downloadCsv(
              "storage-occupancy",
              chamberRows.map((row) => ({
                Facility: row.facility,
                Chamber: row.chamber,
                Capacity: row.capacity,
                Occupied: row.occupied,
                "Utilization %": row.pct,
                "Temp C": row.tempC,
              })),
            )
          }
        >
          Export CSV
        </Button>
      }
    >
      {loading ? (
        <PageSkeleton tiles={4} rows={4} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              label="Overall occupancy"
              value={`${overall}%`}
              hint={`${formatQty(totalCapacity - totalAvailable)} stored`}
              icon={<BarChart3 className="h-4 w-4" />}
            />
            <StatTile
              label="Best chamber"
              value={bestChamber ? `${bestChamber.pct}%` : "—"}
              hint={
                bestChamber ? `${bestChamber.facility} · ${bestChamber.chamber}` : "No chambers"
              }
              tone="success"
            />
            <StatTile
              label="Free slots"
              value={String(emptySlots)}
              hint="Available for booking"
              tone="info"
            />
            <StatTile
              label="Slots in maintenance"
              value={String(alerts)}
              hint="Temporarily blocked"
              tone="accent"
              icon={<Wrench className="h-4 w-4" />}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <Card>
              <p className="text-[13px] font-bold">Occupancy trend (%)</p>
              <p className="text-[11.5px] text-muted">Illustrative trend for the last six months</p>
              <TrendBars data={trend} formatter={(value) => `${value}%`} />
            </Card>
            <Card>
              <p className="text-[13px] font-bold">Occupancy by facility</p>
              <p className="text-[11.5px] text-muted">Share of utilization</p>
              {facilityShare.length > 0 ? (
                <GradeDonut data={facilityShare} />
              ) : (
                <p className="mt-4 text-[12.5px] text-muted">
                  Add a facility to see occupancy by facility.
                </p>
              )}
              <ul className="mt-2 flex flex-col gap-1.5">
                {facilities.map((facility) => (
                  <li key={facility.id} className="flex items-center justify-between text-[12px]">
                    <span className="truncate text-muted">{facility.name}</span>
                    <span className="tnum font-semibold">
                      {occupancyPct(facility.totalQuintal, facility.availableQuintal)}%
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <DataTable
            rows={chamberRows}
            columns={columns}
            rowKey={(row) => row.id}
            searchText={(row) => `${row.facility} ${row.chamber}`}
            searchPlaceholder="Search facility or chamber"
            exportName="storage-chamber-occupancy"
            empty={{
              title: "No chambers yet",
              body: "Add a facility with chambers to analyse occupancy.",
              action: (
                <Button size="sm" onClick={() => navigate("/storage/facilities/new")}>
                  Add facility
                </Button>
              ),
            }}
          />
        </>
      )}
    </Page>
  );
}

/* -------------------------------- Slot management ------------------------------- */

export function SlotManagementScreen() {
  const navigate = useNavigate();
  const { warehouseSlots, facilities, update, toast } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = warehouseSlots.find((slot) => slot.id === selectedId) ?? null;

  const facilityName = (facilityId: string) =>
    facilities.find((item) => item.id === facilityId)?.name ?? facilityId;

  const columns: DataColumn<WarehouseSlot>[] = [
    {
      key: "code",
      header: "Slot",
      primary: true,
      render: (row) => (
        <div>
          <p className="tnum text-[13px] font-bold">{row.code}</p>
          <p className="text-[11px] text-muted">
            {facilityName(row.facilityId)} · {row.chamber}
          </p>
        </div>
      ),
      sortValue: (row) => row.code,
    },
    {
      key: "capacityQuintal",
      header: "Capacity",
      render: (row) => <span className="tnum">{formatQty(row.capacityQuintal)}</span>,
      sortValue: (row) => row.capacityQuintal,
    },
    {
      key: "occupiedQuintal",
      header: "Occupied",
      render: (row) => (
        <span className="tnum">
          {formatQty(row.occupiedQuintal)}{" "}
          <span className="text-muted">
            (
            {row.capacityQuintal > 0
              ? Math.round((row.occupiedQuintal / row.capacityQuintal) * 100)
              : 0}
            %)
          </span>
        </span>
      ),
      sortValue: (row) => row.occupiedQuintal,
    },
    {
      key: "crop",
      header: "Produce",
      render: (row) => (
        <span className="text-[12.5px]">{row.crop ? crops[row.crop].label : "—"}</span>
      ),
      sortValue: (row) => row.crop ?? "",
    },
    {
      key: "tempC",
      header: "Temp",
      render: (row) => <span className="tnum">{row.tempC}°C</span>,
      sortValue: (row) => row.tempC,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <Badge tone={slotTone[row.status]}>{slotLabel[row.status]}</Badge>,
      sortValue: (row) => row.status,
    },
  ];

  return (
    <Page
      title="Storage slot management"
      subtitle="Every slot across your chambers with occupancy, produce and maintenance status."
      action={
        <Button size="sm" variant="outline" onClick={() => navigate("/storage/facilities")}>
          Facilities
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Total slots"
          value={String(warehouseSlots.length)}
          hint="Configured across facilities"
          icon={<LayoutGrid className="h-4 w-4" />}
        />
        <StatTile
          label="Occupied"
          value={String(warehouseSlots.filter((slot) => slot.status === "occupied").length)}
          hint="Holding produce"
          tone="accent"
        />
        <StatTile
          label="Available"
          value={String(warehouseSlots.filter((slot) => slot.status === "available").length)}
          hint="Ready to book"
          tone="success"
        />
        <StatTile
          label="Maintenance"
          value={String(warehouseSlots.filter((slot) => slot.status === "maintenance").length)}
          hint="Blocked"
          tone="info"
          icon={<Wrench className="h-4 w-4" />}
        />
      </div>

      <DataTable
        rows={warehouseSlots}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => setSelectedId(row.id)}
        searchText={(row) =>
          `${row.code} ${facilityName(row.facilityId)} ${row.chamber} ${row.status}`
        }
        searchPlaceholder="Search slot, facility or chamber"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "occupied", label: "Occupied" },
              { value: "available", label: "Available" },
              { value: "maintenance", label: "Maintenance" },
            ],
            getValue: (row) => row.status,
          },
          {
            key: "facilityId",
            label: "facilities",
            options: facilities.map((facility) => ({ value: facility.id, label: facility.name })),
            getValue: (row) => row.facilityId,
          },
        ]}
        exportName="storage-slots"
        empty={{
          title: "No slots configured",
          body: "Generate slots from a facility's warehouse layout to manage individual storage positions.",
          action: (
            <Button size="sm" onClick={() => navigate("/storage/facilities")}>
              Open facilities
            </Button>
          ),
        }}
      />

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Slot ${selected.code}` : "Slot"}
        subtitle={
          selected ? `${facilityName(selected.facilityId)} · ${selected.chamber}` : undefined
        }
      >
        {selected ? (
          <div className="flex flex-col gap-4">
            <InfoGrid
              items={[
                {
                  label: "Status",
                  value: (
                    <Badge tone={slotTone[selected.status]}>{slotLabel[selected.status]}</Badge>
                  ),
                },
                { label: "Capacity", value: formatQty(selected.capacityQuintal) },
                { label: "Occupied", value: formatQty(selected.occupiedQuintal) },
                { label: "Produce", value: selected.crop ? crops[selected.crop].label : "—" },
                { label: "Temperature", value: `${selected.tempC}°C` },
                { label: "Slot ID", value: selected.id },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              {selected.status !== "available" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    update("warehouseSlots", selected.id, {
                      status: "available",
                      occupiedQuintal: 0,
                      crop: undefined,
                    });
                    toast(`Slot ${selected.code} marked available`, "info");
                  }}
                >
                  Make available
                </Button>
              ) : null}
              {selected.status !== "maintenance" ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    update("warehouseSlots", selected.id, {
                      status: "maintenance",
                      occupiedQuintal: 0,
                      crop: undefined,
                    });
                    toast(`Slot ${selected.code} blocked for maintenance`, "info");
                  }}
                >
                  <Wrench className="h-3.5 w-3.5" /> Block for maintenance
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate(`/storage/facilities/${selected.facilityId}/layout`)}
              >
                Open layout
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>
    </Page>
  );
}
