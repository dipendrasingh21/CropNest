import { useState } from "react";
import { Layers, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  SelectInput,
  Sheet,
  TextInput,
  type BadgeTone,
} from "../../components/ui";
import { cropKeys, crops } from "../../data/mock";
import { cropImage, formatINR, formatQty, gradeTone } from "../../lib/format";
import { useStore } from "../../store/store";
import type { CropKey, Grade, LotStatus } from "../../types";

const statusMeta: Record<LotStatus, { label: string; tone: BadgeTone }> = {
  ready: { label: "Ready", tone: "success" },
  in_storage: { label: "In storage", tone: "info" },
  listed: { label: "Listed", tone: "accent" },
  sold: { label: "Sold", tone: "neutral" },
};

interface LotForm {
  crop: CropKey;
  qty: string;
  farmers: string;
  price: string;
  grade: Grade;
}

const emptyForm: LotForm = { crop: "wheat", qty: "", farmers: "", price: "", grade: "A+" };

export function FpoLots() {
  const navigate = useNavigate();
  const { fpoLots, addConsolidatedLot, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<LotForm>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof LotForm, string>>>({});

  const update = (key: keyof LotForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = () => {
    const nextErrors: Partial<Record<keyof LotForm, string>> = {};
    const qty = Number(form.qty);
    const farmers = Number(form.farmers);
    const price = Number(form.price);
    if (!Number.isFinite(qty) || qty <= 0) nextErrors.qty = "Enter quantity above 0 qtl";
    if (!Number.isFinite(farmers) || farmers < 1) nextErrors.farmers = "At least 1 farmer";
    if (!Number.isFinite(price) || price <= 0) nextErrors.price = "Enter an asking price";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    addConsolidatedLot({
      crop: form.crop,
      variety: crops[form.crop].variety,
      qtyQuintal: qty,
      farmers,
      grade: form.grade,
      pricePerQuintal: price,
    });
    toast(`${crops[form.crop].label} aggregation created and listed`);
    setForm(emptyForm);
    setOpen(false);
  };

  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">Consolidated lots</h1>
          <p className="mt-1 text-[12.5px] text-muted">
            Aggregated produce sold as one verified lot
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" strokeWidth={2.4} /> Aggregate
        </Button>
      </div>

      {fpoLots.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="No consolidated lots"
          body="Combine member produce into a single lot to negotiate better prices with buyers."
          action={
            <Button size="sm" onClick={() => setOpen(true)}>
              Create aggregation
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {fpoLots.map((lot) => {
            const meta = statusMeta[lot.status];
            return (
              <Card key={lot.id} className="p-4">
                <div className="flex items-center gap-3">
                  <img
                    src={cropImage(lot.crop)}
                    alt={lot.crop}
                    className="h-14 w-14 shrink-0 rounded-2xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[14px] font-bold capitalize">
                        {lot.crop} · {lot.variety}
                      </p>
                      <Badge tone={gradeTone[lot.grade]}>{lot.grade}</Badge>
                    </div>
                    <p className="tnum mt-1 text-[12px] font-medium text-muted">
                      {formatQty(lot.qtyQuintal)} from {lot.farmers} farmers
                    </p>
                    <p className="tnum mt-0.5 text-[13px] font-bold">
                      {formatINR(lot.pricePerQuintal)}/qtl
                    </p>
                  </div>
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    {lot.id}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/fpo/lots/${lot.id}/passport`)}
                    >
                      Passport
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => navigate(`/fpo/lots/${lot.id}`)}
                    >
                      Details
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Create aggregation"
        subtitle="Combine member produce into a single consolidated lot for buyers."
      >
        <div className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Crop">
              <SelectInput
                value={form.crop}
                onChange={(event) => update("crop", event.target.value)}
              >
                {cropKeys.map((key) => (
                  <option key={key} value={key}>
                    {crops[key].label}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Grade">
              <SelectInput
                value={form.grade}
                onChange={(event) => update("grade", event.target.value)}
              >
                {(["A+", "A", "B", "C"] as Grade[]).map((grade) => (
                  <option key={grade} value={grade}>
                    Grade {grade}
                  </option>
                ))}
              </SelectInput>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantity (qtl)" error={errors.qty}>
              <TextInput
                value={form.qty}
                onChange={(event) => update("qty", event.target.value)}
                inputMode="numeric"
                placeholder="420"
              />
            </Field>
            <Field label="Farmers contributing" error={errors.farmers}>
              <TextInput
                value={form.farmers}
                onChange={(event) => update("farmers", event.target.value)}
                inputMode="numeric"
                placeholder="5"
              />
            </Field>
          </div>
          <Field label="Asking price (₹/qtl)" error={errors.price}>
            <TextInput
              value={form.price}
              onChange={(event) => update("price", event.target.value)}
              inputMode="numeric"
              placeholder="2440"
            />
          </Field>
          <Button full size="lg" onClick={submit}>
            Create &amp; list lot
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
