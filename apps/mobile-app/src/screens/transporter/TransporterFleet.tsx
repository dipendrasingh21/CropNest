import { useState } from "react";
import { Truck } from "lucide-react";
import { Badge, Button, Card, Field, Sheet, TextInput, type BadgeTone } from "../../components/ui";
import { formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import type { Vehicle } from "../../types";

const statusMeta: Record<Vehicle["status"], { label: string; tone: BadgeTone }> = {
  available: { label: "Available", tone: "success" },
  on_trip: { label: "On trip", tone: "info" },
  maintenance: { label: "Maintenance", tone: "warning" },
};

export function TransporterFleet() {
  const { vehicles, addVehicle, setVehicleStatus, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [number, setNumber] = useState("");
  const [model, setModel] = useState("");
  const [capacity, setCapacity] = useState("");
  const [errors, setErrors] = useState<{ number?: string; model?: string; capacity?: string }>({});

  const totalCapacity = vehicles.reduce((sum, vehicle) => sum + vehicle.capacityQuintal, 0);
  const freeCount = vehicles.filter((vehicle) => vehicle.status === "available").length;

  const submit = () => {
    const nextErrors: { number?: string; model?: string; capacity?: string } = {};
    const cap = Number(capacity);
    if (!number.trim()) nextErrors.number = "Enter the vehicle number";
    if (!model.trim()) nextErrors.model = "Enter the make & model";
    if (!Number.isFinite(cap) || cap <= 0) nextErrors.capacity = "Capacity must be above 0 qtl";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    addVehicle({
      number: number.trim().toUpperCase(),
      model: model.trim(),
      capacityQuintal: cap,
    });
    toast(`${number.trim().toUpperCase()} added to your fleet`);
    setNumber("");
    setModel("");
    setCapacity("");
    setOpen(false);
  };

  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">Fleet</h1>
          <p className="tnum mt-1 text-[12.5px] text-muted">
            {vehicles.length} vehicles · {freeCount} free · {formatQty(totalCapacity)} capacity
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          Add vehicle
        </Button>
      </div>

      <div className="flex flex-col gap-3">
        {vehicles.map((vehicle) => {
          const meta = statusMeta[vehicle.status];
          return (
            <Card key={vehicle.id} className="p-4">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mint text-brand dark:text-brandInk">
                  <Truck className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold">{vehicle.number}</p>
                  <p className="truncate text-[11.5px] text-muted">{vehicle.model}</p>
                </div>
                <Badge tone={meta.tone}>{meta.label}</Badge>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
                <p className="tnum text-[12px] font-medium text-muted">
                  Capacity{" "}
                  <span className="font-bold text-ink">{formatQty(vehicle.capacityQuintal)}</span>
                </p>
                {vehicle.status === "on_trip" ? (
                  <span className="text-[11.5px] font-medium text-muted">
                    Finishes after delivery
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const next = vehicle.status === "available" ? "maintenance" : "available";
                      setVehicleStatus(vehicle.id, next);
                      toast(
                        next === "available"
                          ? `${vehicle.number} marked available`
                          : `${vehicle.number} moved to maintenance`,
                        "info",
                      );
                    }}
                  >
                    {vehicle.status === "available" ? "Mark maintenance" : "Mark available"}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Add vehicle"
        subtitle="Fleet records are stored in this browser for the demo."
      >
        <div className="flex flex-col gap-3.5">
          <Field label="Vehicle number" error={errors.number}>
            <TextInput
              value={number}
              onChange={(event) => {
                setNumber(event.target.value);
                setErrors((current) => ({ ...current, number: undefined }));
              }}
              placeholder="UP-85 XY 1234"
            />
          </Field>
          <Field label="Make & model" error={errors.model}>
            <TextInput
              value={model}
              onChange={(event) => {
                setModel(event.target.value);
                setErrors((current) => ({ ...current, model: undefined }));
              }}
              placeholder="Eicher Pro 2049"
            />
          </Field>
          <Field label="Capacity (qtl)" error={errors.capacity}>
            <TextInput
              value={capacity}
              onChange={(event) => {
                setCapacity(event.target.value);
                setErrors((current) => ({ ...current, capacity: undefined }));
              }}
              inputMode="numeric"
              placeholder="90"
            />
          </Field>
          <Button full size="lg" onClick={submit}>
            Add to fleet
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
