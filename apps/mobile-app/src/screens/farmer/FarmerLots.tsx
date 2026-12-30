import { useMemo, useState } from "react";
import { Package, Plus, ScanLine, Search } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { LotRow } from "../../components/LotCard";
import {
  Badge,
  Button,
  Chip,
  EmptyState,
  Field,
  SelectInput,
  Sheet,
  TextInput,
} from "../../components/ui";
import { cropKeys, crops, TODAY } from "../../data/mock";
import { gradeTone } from "../../lib/format";
import { useStore } from "../../store/store";
import type { CropKey, Grade, ProduceLot } from "../../types";

type StatusFilter = "all" | ProduceLot["status"];

export function previewGrade(crop: CropKey, moisture: number): Grade {
  if (["tomato", "sugarcane", "potato", "onion"].includes(crop)) return "A";
  if (moisture <= 10.5) return "A+";
  if (moisture <= 12) return "A";
  if (moisture <= 14) return "B";
  return "C";
}

interface LotForm {
  crop: CropKey;
  variety: string;
  qty: string;
  moisture: string;
  price: string;
  village: string;
  harvestDate: string;
}

const emptyForm: LotForm = {
  crop: "wheat",
  variety: crops.wheat.variety,
  qty: "",
  moisture: "10.5",
  price: "",
  village: "",
  harvestDate: TODAY,
};

export function FarmerLots() {
  const navigate = useNavigate();
  const { lots, addLot, toast } = useStore();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [form, setForm] = useState<LotForm>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof LotForm, string>>>({});

  const createOpen = params.get("new") === "1";
  const setCreateOpen = (open: boolean) => {
    if (!open) {
      setForm(emptyForm);
      setErrors({});
    }
    setParams(open ? { new: "1" } : {}, { replace: true });
  };

  const myLots = useMemo(() => lots.filter((lot) => lot.mine), [lots]);
  const query = search.trim().toLowerCase();
  const filtered = myLots.filter((lot) => {
    const matchesStatus = status === "all" || lot.status === status;
    const matchesQuery =
      !query ||
      lot.crop.includes(query) ||
      lot.variety.toLowerCase().includes(query) ||
      lot.id.toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });

  const moistureValue = Number(form.moisture);
  const grade = previewGrade(form.crop, Number.isFinite(moistureValue) ? moistureValue : 12);

  const updateField = (key: keyof LotForm, value: string) => {
    setForm((current) => {
      if (key === "crop") {
        const nextCrop = value as CropKey;
        return { ...current, crop: nextCrop, variety: crops[nextCrop].variety };
      }
      return { ...current, [key]: value };
    });
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = () => {
    const nextErrors: Partial<Record<keyof LotForm, string>> = {};
    const qty = Number(form.qty);
    const moisture = Number(form.moisture);
    const price = Number(form.price);

    if (!form.variety.trim()) nextErrors.variety = "Add a variety name";
    if (!Number.isFinite(qty) || qty <= 0) nextErrors.qty = "Enter quantity above 0 qtl";
    if (!Number.isFinite(moisture) || moisture <= 0 || moisture > 100)
      nextErrors.moisture = "Moisture must be between 1 and 100%";
    if (!Number.isFinite(price) || price <= 0) nextErrors.price = "Enter an asking price";
    if (!form.village.trim()) nextErrors.village = "Add your village";
    if (!form.harvestDate) nextErrors.harvestDate = "Pick a harvest date";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const lot = addLot({
      crop: form.crop,
      variety: form.variety.trim(),
      qtyQuintal: qty,
      grade,
      moisturePct: moisture,
      pricePerQuintal: price,
      village: form.village.trim(),
      harvestDate: form.harvestDate,
    });
    toast(`Lot ${lot.id} created · AI grade ${grade} (simulated)`);
    setForm(emptyForm);
    setParams({}, { replace: true });
    navigate(`/farmer/lots/${lot.id}`);
  };

  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">My produce lots</h1>
          <p className="mt-1 text-[12.5px] text-muted">
            Traceable lots from {myLots.length} harvests
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" strokeWidth={2.4} /> New lot
        </Button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <TextInput
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search crop, variety or lot ID"
          aria-label="Search produce lots"
          className="pl-10"
        />
      </div>

      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {(
          [
            ["all", "All"],
            ["ready", "Ready"],
            ["in_storage", "In storage"],
            ["listed", "Listed"],
          ] as Array<[StatusFilter, string]>
        ).map(([value, label]) => (
          <Chip key={value} active={status === value} onClick={() => setStatus(value)}>
            {label}
          </Chip>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={<Package className="h-5 w-5" />}
            title={myLots.length === 0 ? "No lots yet" : "Nothing matches"}
            body={
              myLots.length === 0
                ? "Create your first produce lot with AI grade preview and a shareable lot passport."
                : "Try a different crop, status or search term."
            }
            action={
              myLots.length === 0 ? (
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" /> Create a lot
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setStatus("all");
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-2.5">
          {filtered.map((lot) => (
            <LotRow key={lot.id} lot={lot} onSelect={() => navigate(`/farmer/lots/${lot.id}`)} />
          ))}
        </div>
      )}

      <Sheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create produce lot"
        subtitle="Lot passport and AI grading are simulated in this frontend demo."
      >
        <div className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Crop">
              <SelectInput
                value={form.crop}
                onChange={(event) => updateField("crop", event.target.value)}
              >
                {cropKeys.map((key) => (
                  <option key={key} value={key}>
                    {crops[key].label}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Variety" error={errors.variety}>
              <TextInput
                value={form.variety}
                onChange={(event) => updateField("variety", event.target.value)}
                placeholder="e.g. Sharbati"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantity (qtl)" error={errors.qty}>
              <TextInput
                value={form.qty}
                onChange={(event) => updateField("qty", event.target.value)}
                inputMode="numeric"
                placeholder="180"
              />
            </Field>
            <Field label="Moisture (%)" error={errors.moisture}>
              <TextInput
                value={form.moisture}
                onChange={(event) => updateField("moisture", event.target.value)}
                inputMode="decimal"
                placeholder="10.5"
              />
            </Field>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-dashed border-mintStrong bg-mint/50 p-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-brand shadow-card dark:text-mintStrong">
              <ScanLine className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold">
                AI grade preview <span className="font-medium text-muted">(simulated)</span>
              </p>
              <p className="tnum text-[11px] text-muted">From {form.moisture || "0"}% moisture</p>
            </div>
            <Badge tone={gradeTone[grade]}>Grade {grade}</Badge>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Asking price (₹/qtl)" error={errors.price}>
              <TextInput
                value={form.price}
                onChange={(event) => updateField("price", event.target.value)}
                inputMode="numeric"
                placeholder="2410"
              />
            </Field>
            <Field label="Village / mandi" error={errors.village}>
              <TextInput
                value={form.village}
                onChange={(event) => updateField("village", event.target.value)}
                placeholder="Chhata"
              />
            </Field>
          </div>

          <Field label="Harvest date" error={errors.harvestDate}>
            <TextInput
              type="date"
              value={form.harvestDate}
              onChange={(event) => updateField("harvestDate", event.target.value)}
            />
          </Field>

          <Button full size="lg" onClick={submit}>
            Create lot &amp; build passport
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
