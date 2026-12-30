import {
  Bookmark,
  GitCompare,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Store,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  Progress,
  SelectInput,
  Sheet,
  StatTile,
  TextInput,
} from "../../components/ui";
import { cropKeys, crops } from "../../data/mock";
import { cropImage, formatDate, formatINR, formatQty, gradeTone } from "../../lib/format";
import { useStore } from "../../store/store";
import type { CropKey, Grade, ProduceLot, Supplier } from "../../types";
import { DataTable, type DataColumn } from "../shared/DataTable";
import { FormFields, useForm, type FormField } from "../shared/Form";
import { Page } from "../shared/Page";

const grades: Grade[] = ["A+", "A", "B", "C"];
const gradeOptions = grades.map((grade) => ({ value: grade, label: `Grade ${grade}` }));
const cropOptions = cropKeys.map((key) => ({ value: key, label: crops[key].label }));

/* ----------------------------- Advanced filters ----------------------------- */

export function BuyerMarketFiltersScreen() {
  const navigate = useNavigate();
  const { lots } = useStore();
  const [crop, setCrop] = useState("all");
  const [grade, setGrade] = useState("all");
  const [district, setDistrict] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [maxMoisture, setMaxMoisture] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState("price_asc");

  const districts = useMemo(() => Array.from(new Set(lots.map((lot) => lot.district))), [lots]);

  const available = useMemo(() => lots.filter((lot) => lot.status !== "sold"), [lots]);

  const results = useMemo(() => {
    const min = Number(minPrice);
    const max = Number(maxPrice);
    const moisture = Number(maxMoisture);
    const filtered = available.filter((lot) => {
      if (crop !== "all" && lot.crop !== crop) return false;
      if (grade !== "all" && lot.grade !== grade) return false;
      if (district !== "all" && lot.district !== district) return false;
      if (minPrice && Number.isFinite(min) && lot.pricePerQuintal < min) return false;
      if (maxPrice && Number.isFinite(max) && lot.pricePerQuintal > max) return false;
      if (maxMoisture && Number.isFinite(moisture) && lot.moisturePct > moisture) return false;
      if (verifiedOnly && !lot.verified) return false;
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === "price_asc") return a.pricePerQuintal - b.pricePerQuintal;
      if (sortBy === "price_desc") return b.pricePerQuintal - a.pricePerQuintal;
      if (sortBy === "moisture_asc") return a.moisturePct - b.moisturePct;
      if (sortBy === "qty_desc") return b.qtyQuintal - a.qtyQuintal;
      return a.harvestDate < b.harvestDate ? 1 : -1;
    });
  }, [available, crop, grade, district, minPrice, maxPrice, maxMoisture, verifiedOnly, sortBy]);

  const reset = () => {
    setCrop("all");
    setGrade("all");
    setDistrict("all");
    setMinPrice("");
    setMaxPrice("");
    setMaxMoisture("");
    setVerifiedOnly(false);
    setSortBy("price_asc");
  };

  const activeFilters =
    (crop !== "all" ? 1 : 0) +
    (grade !== "all" ? 1 : 0) +
    (district !== "all" ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (maxMoisture ? 1 : 0) +
    (verifiedOnly ? 1 : 0);

  return (
    <Page
      title="Advanced marketplace filters"
      subtitle="Narrow the marketplace by produce, grade, moisture, price band, district and verification."
      action={
        <Button size="sm" variant="outline" onClick={reset} disabled={activeFilters === 0}>
          Reset filters
        </Button>
      }
    >
      <Card className="p-5">
        <div className="flex items-center gap-2 text-[13px] font-bold">
          <SlidersHorizontal className="h-4 w-4 text-brand dark:text-mintStrong" /> Filter lots
          {activeFilters > 0 ? <Badge tone="brand">{activeFilters} active</Badge> : null}
        </div>

        <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Produce">
            <SelectInput value={crop} onChange={(event) => setCrop(event.target.value)}>
              <option value="all">All produce</option>
              {cropKeys.map((key) => (
                <option key={key} value={key}>
                  {crops[key].label}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Minimum grade">
            <SelectInput value={grade} onChange={(event) => setGrade(event.target.value)}>
              <option value="all">Any grade</option>
              {gradeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="District / mandi">
            <SelectInput value={district} onChange={(event) => setDistrict(event.target.value)}>
              <option value="all">All districts</option>
              {districts.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Sort results">
            <SelectInput value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="moisture_asc">Lowest moisture first</option>
              <option value="qty_desc">Largest quantity first</option>
              <option value="harvest_desc">Newest harvest first</option>
            </SelectInput>
          </Field>
          <Field label="Min price (₹/qtl)">
            <TextInput
              inputMode="numeric"
              value={minPrice}
              onChange={(event) => setMinPrice(event.target.value)}
              placeholder="e.g. 1400"
            />
          </Field>
          <Field label="Max price (₹/qtl)">
            <TextInput
              inputMode="numeric"
              value={maxPrice}
              onChange={(event) => setMaxPrice(event.target.value)}
              placeholder="e.g. 3000"
            />
          </Field>
          <Field label="Max moisture (%)">
            <TextInput
              inputMode="decimal"
              value={maxMoisture}
              onChange={(event) => setMaxMoisture(event.target.value)}
              placeholder="e.g. 12"
            />
          </Field>
          <div className="flex items-end">
            <label className="flex w-full items-center gap-2.5 rounded-2xl border border-line bg-surface2/60 px-4 py-3 text-[12.5px] font-semibold">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(event) => setVerifiedOnly(event.target.checked)}
                className="h-4 w-4 accent-[rgb(var(--brand))]"
              />
              Verified lots only
            </label>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {grades.map((item) => (
            <Chip
              key={item}
              active={grade === item}
              onClick={() => setGrade(grade === item ? "all" : item)}
            >
              Grade {item}
            </Chip>
          ))}
          <Chip active={verifiedOnly} onClick={() => setVerifiedOnly(!verifiedOnly)}>
            Verified only
          </Chip>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[14px] font-bold">
            {results.length} matching lot{results.length === 1 ? "" : "s"}
          </p>
          <p className="text-[12px] text-muted">Preview updates live as you change filters.</p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => navigate("/buyer/compare")}>
          <GitCompare className="h-4 w-4" /> Compare lots
        </Button>
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={<SlidersHorizontal className="h-5 w-5" />}
          title="No lots match these filters"
          body="Relax the price band, moisture limit or grade to see more produce."
          action={
            <Button size="sm" variant="secondary" onClick={reset}>
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((lot) => (
            <Card key={lot.id} className="flex flex-col p-4">
              <div className="flex items-start gap-3">
                <img
                  src={cropImage(lot.crop)}
                  alt={crops[lot.crop].label}
                  className="h-12 w-12 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-bold">
                    {crops[lot.crop].label} · {lot.variety}
                  </p>
                  <p className="tnum truncate text-[11.5px] text-muted">
                    {lot.id} · {lot.village}, {lot.district}
                  </p>
                </div>
                <Badge tone={gradeTone[lot.grade]}>Grade {lot.grade}</Badge>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-surface2/70 px-2 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                    Price
                  </p>
                  <p className="tnum mt-0.5 text-[12.5px] font-bold">
                    {formatINR(lot.pricePerQuintal)}
                  </p>
                </div>
                <div className="rounded-xl bg-surface2/70 px-2 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                    Qty
                  </p>
                  <p className="tnum mt-0.5 text-[12.5px] font-bold">{formatQty(lot.qtyQuintal)}</p>
                </div>
                <div className="rounded-xl bg-surface2/70 px-2 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                    Moisture
                  </p>
                  <p className="tnum mt-0.5 text-[12.5px] font-bold">{lot.moisturePct}%</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/60 pt-3">
                {lot.verified ? (
                  <Badge tone="success">Verified lot</Badge>
                ) : (
                  <Badge tone="warning">Unverified</Badge>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`/buyer/lots/${lot.id}`)}
                >
                  Open lot
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}

/* -------------------------------- Compare lots -------------------------------- */

const compareAttributes: Array<{ label: string; render: (lot: ProduceLot) => string }> = [
  { label: "Price (₹/qtl)", render: (lot) => formatINR(lot.pricePerQuintal) },
  { label: "Total value", render: (lot) => formatINR(lot.pricePerQuintal * lot.qtyQuintal) },
  { label: "Grade", render: (lot) => `Grade ${lot.grade}` },
  { label: "Moisture", render: (lot) => `${lot.moisturePct}%` },
  { label: "Quantity", render: (lot) => formatQty(lot.qtyQuintal) },
  { label: "Variety", render: (lot) => lot.variety },
  { label: "Origin", render: (lot) => `${lot.village}, ${lot.district}` },
  {
    label: "Seller",
    render: (lot) => `${lot.ownerName} (${lot.ownerType === "fpo" ? "FPO" : "Farmer"})`,
  },
  { label: "Harvest date", render: (lot) => formatDate(lot.harvestDate) },
  { label: "Verification", render: (lot) => (lot.verified ? "Verified" : "Pending") },
  { label: "Status", render: (lot) => lot.status.replace("_", " ") },
];

export function CompareLotsScreen() {
  const navigate = useNavigate();
  const { lots, compareLotIds, toggleCompare, toast } = useStore();
  const [query, setQuery] = useState("");

  const selected = compareLotIds
    .map((id) => lots.find((lot) => lot.id === id))
    .filter((lot): lot is ProduceLot => Boolean(lot));

  const candidates = lots.filter((lot) => {
    const needle = query.trim().toLowerCase();
    if (lot.status === "sold") return false;
    if (compareLotIds.includes(lot.id)) return false;
    return (
      !needle ||
      `${lot.id} ${lot.crop} ${lot.variety} ${lot.village}`.toLowerCase().includes(needle)
    );
  });

  const lowestPrice =
    selected.length > 0 ? Math.min(...selected.map((lot) => lot.pricePerQuintal)) : 0;
  const lowestMoisture =
    selected.length > 0 ? Math.min(...selected.map((lot) => lot.moisturePct)) : 0;
  const gradeRank: Record<Grade, number> = { "A+": 4, A: 3, B: 2, C: 1 };
  const bestGrade =
    selected.length > 0 ? Math.max(...selected.map((lot) => gradeRank[lot.grade])) : 0;

  const add = (lot: ProduceLot) => {
    if (compareLotIds.length >= 4) {
      toast("You can compare up to 4 lots at once", "warning");
      return;
    }
    toggleCompare(lot.id);
  };

  return (
    <Page
      title="Compare produce lots"
      subtitle="Place up to 4 lots side by side and compare price, grade, moisture, origin and verification."
      action={
        selected.length > 0 ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              selected.forEach((lot) => toggleCompare(lot.id));
            }}
          >
            Clear comparison
          </Button>
        ) : undefined
      }
    >
      {selected.length === 0 ? (
        <EmptyState
          icon={<GitCompare className="h-5 w-5" />}
          title="No lots selected for comparison"
          body="Add lots from the picker below. You can compare up to 4 at once."
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line/70 bg-surface2/60">
                  <th className="w-36 px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Attribute
                  </th>
                  {selected.map((lot) => (
                    <th key={lot.id} className="min-w-[160px] px-4 py-3 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <img
                            src={cropImage(lot.crop)}
                            alt={crops[lot.crop].label}
                            className="h-9 w-9 rounded-xl object-cover"
                          />
                          <div>
                            <p className="text-[12.5px] font-bold">
                              {crops[lot.crop].label} · {lot.variety}
                            </p>
                            <p className="tnum text-[10.5px] font-medium text-muted">{lot.id}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCompare(lot.id)}
                          aria-label={`Remove ${lot.id} from comparison`}
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {compareAttributes.map((attribute) => (
                  <tr key={attribute.label} className="border-b border-line/50 last:border-0">
                    <th scope="row" className="px-4 py-2.5 text-[11.5px] font-semibold text-muted">
                      {attribute.label}
                    </th>
                    {selected.map((lot) => {
                      const isBest =
                        (attribute.label === "Price (₹/qtl)" &&
                          lot.pricePerQuintal === lowestPrice) ||
                        (attribute.label === "Moisture" && lot.moisturePct === lowestMoisture) ||
                        (attribute.label === "Grade" && gradeRank[lot.grade] === bestGrade);
                      return (
                        <td
                          key={lot.id}
                          className={`px-4 py-2.5 text-[12.5px] ${isBest ? "font-bold text-success" : "text-ink"}`}
                        >
                          {attribute.render(lot)}
                          {isBest ? (
                            <span className="ml-1.5 text-[10px] font-bold uppercase tracking-wide">
                              Best
                            </span>
                          ) : null}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr>
                  <td className="px-4 py-3" />
                  {selected.map((lot) => (
                    <td key={lot.id} className="px-4 py-3">
                      <Button size="sm" onClick={() => navigate(`/buyer/lots/${lot.id}`)}>
                        View &amp; bid
                      </Button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[13.5px] font-bold">
              Add lots to compare ({compareLotIds.length}/4)
            </p>
            <p className="text-[12px] text-muted">Search by lot ID, crop, variety or village.</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <TextInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search lots"
              aria-label="Search lots to compare"
              className="h-11 pl-10"
            />
          </div>
        </div>

        {candidates.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
            No more lots available to add. Remove a selected lot or clear filters.
          </p>
        ) : (
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {candidates.slice(0, 9).map((lot) => (
              <div
                key={lot.id}
                className="flex items-center gap-3 rounded-2xl border border-line/70 p-3"
              >
                <img
                  src={cropImage(lot.crop)}
                  alt={crops[lot.crop].label}
                  className="h-10 w-10 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold">
                    {crops[lot.crop].label} · {lot.variety}
                  </p>
                  <p className="tnum truncate text-[11px] text-muted">
                    {formatINR(lot.pricePerQuintal)}/qtl · {lot.moisturePct}% · {lot.village}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => add(lot)}
                  disabled={compareLotIds.length >= 4}
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </Page>
  );
}

/* --------------------------------- Saved lots --------------------------------- */

export function SavedLotsScreen() {
  const navigate = useNavigate();
  const { lots, savedLotIds, toggleSaved, toast } = useStore();
  const saved = lots.filter((lot) => savedLotIds.includes(lot.id));

  return (
    <Page
      title="Saved lots"
      subtitle="Lots you bookmarked while browsing the marketplace."
      action={
        <Button size="sm" onClick={() => navigate("/buyer/market")}>
          Browse marketplace
        </Button>
      }
    >
      {saved.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-5 w-5" />}
          title="No saved lots yet"
          body="Tap the bookmark on any marketplace lot to keep it here for quick bidding."
          action={
            <Button size="sm" onClick={() => navigate("/buyer/market")}>
              Browse marketplace
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {saved.map((lot) => (
            <Card key={lot.id} className="flex flex-col p-4">
              <div className="flex items-start gap-3">
                <img
                  src={cropImage(lot.crop)}
                  alt={crops[lot.crop].label}
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold">
                    {crops[lot.crop].label} · {lot.variety}
                  </p>
                  <p className="tnum truncate text-[11.5px] text-muted">
                    {lot.id} · {lot.village}, {lot.district}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge tone={gradeTone[lot.grade]}>Grade {lot.grade}</Badge>
                    {lot.verified ? (
                      <Badge tone="success">Verified</Badge>
                    ) : (
                      <Badge tone="warning">Pending</Badge>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-surface2/70 p-2 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                    Price
                  </p>
                  <p className="tnum text-[12.5px] font-bold">{formatINR(lot.pricePerQuintal)}</p>
                </div>
                <div className="rounded-xl bg-surface2/70 p-2 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                    Qty
                  </p>
                  <p className="tnum text-[12.5px] font-bold">{formatQty(lot.qtyQuintal)}</p>
                </div>
                <div className="rounded-xl bg-surface2/70 p-2 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                    Moisture
                  </p>
                  <p className="tnum text-[12.5px] font-bold">{lot.moisturePct}%</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/60 pt-3">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    toggleSaved(lot.id);
                    toast(`${lot.id} removed from saved lots`, "info");
                  }}
                >
                  <Bookmark className="h-3.5 w-3.5" /> Remove
                </Button>
                <Button size="sm" onClick={() => navigate(`/buyer/lots/${lot.id}`)}>
                  View &amp; bid
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}

/* ---------------------------------- Suppliers --------------------------------- */

export function SuppliersScreen() {
  const navigate = useNavigate();
  const { suppliers, create, makeId, toast } = useStore();
  const [open, setOpen] = useState(false);

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "name",
        label: "Supplier name",
        required: true,
        span: 2,
        placeholder: "e.g. Mathura Kisan Producer Co.",
      },
      {
        name: "type",
        label: "Supplier type",
        type: "select",
        required: true,
        options: [
          { value: "Farmer", label: "Farmer" },
          { value: "FPO", label: "FPO" },
          { value: "Trader", label: "Trader" },
        ],
      },
      {
        name: "place",
        label: "Village / city",
        required: true,
        placeholder: "e.g. Chhata, Mathura",
      },
      {
        name: "phone",
        label: "Phone",
        type: "tel",
        required: true,
        placeholder: "+91 98765 43210",
      },
      { name: "crop", label: "Primary crop", type: "select", required: true, options: cropOptions },
    ],
    [],
  );

  const form = useForm({ name: "", type: "Farmer", place: "", phone: "", crop: "wheat" }, fields);

  const submit = () => {
    if (!form.validate()) return;
    const supplier: Supplier = {
      id: makeId(
        "SUP",
        suppliers.map((item) => item.id),
      ),
      name: form.values.name.trim(),
      type: form.values.type as Supplier["type"],
      place: form.values.place.trim(),
      crops: [form.values.crop as CropKey],
      rating: 4,
      verified: false,
      lotsSupplied: 0,
      onTimePct: 0,
      phone: form.values.phone.trim(),
    };
    create("suppliers", supplier);
    toast(`${supplier.name} added to suppliers`);
    setOpen(false);
    form.reset();
  };

  const columns: DataColumn<Supplier>[] = [
    {
      key: "name",
      header: "Supplier",
      primary: true,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mint text-brand dark:text-mintStrong">
            <Store className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{row.name}</p>
            <p className="text-[11px] text-muted">
              {row.type} · {row.place}
            </p>
          </div>
        </div>
      ),
      sortValue: (row) => row.name,
    },
    {
      key: "crops",
      header: "Supplies",
      render: (row) => (
        <span className="text-[12.5px]">
          {row.crops.map((crop) => crops[crop].label).join(", ")}
        </span>
      ),
      sortValue: (row) => row.crops.join(","),
    },
    {
      key: "rating",
      header: "Rating",
      render: (row) => (
        <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold">
          <Star className="h-3.5 w-3.5 text-accent" /> {row.rating.toFixed(1)}
        </span>
      ),
      sortValue: (row) => row.rating,
    },
    {
      key: "lotsSupplied",
      header: "Lots supplied",
      render: (row) => <span className="tnum">{row.lotsSupplied}</span>,
      sortValue: (row) => row.lotsSupplied,
    },
    {
      key: "onTimePct",
      header: "On-time",
      render: (row) => (
        <div className="min-w-[80px]">
          <p className="tnum text-[12px] font-semibold">{row.onTimePct}%</p>
          <div className="mt-1">
            <Progress value={row.onTimePct} />
          </div>
        </div>
      ),
      sortValue: (row) => row.onTimePct,
    },
    {
      key: "verified",
      header: "KYC",
      render: (row) => (
        <Badge tone={row.verified ? "success" : "warning"}>
          {row.verified ? "Verified" : "Pending"}
        </Badge>
      ),
      sortValue: (row) => String(row.verified),
    },
  ];

  return (
    <Page
      title="Supplier directory"
      subtitle="Farmers, FPOs and traders you have sourced from — with reliability and on-time delivery history."
      action={
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Add supplier
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Suppliers"
          value={String(suppliers.length)}
          hint="In your network"
          icon={<Store className="h-4 w-4" />}
        />
        <StatTile
          label="Verified"
          value={String(suppliers.filter((item) => item.verified).length)}
          hint="KYC completed"
          tone="success"
        />
        <StatTile
          label="Avg rating"
          value={(
            suppliers.reduce((sum, item) => sum + item.rating, 0) / Math.max(1, suppliers.length)
          ).toFixed(1)}
          hint="Across suppliers"
          tone="accent"
        />
        <StatTile
          label="Lots supplied"
          value={String(suppliers.reduce((sum, item) => sum + item.lotsSupplied, 0))}
          hint="All time"
          tone="info"
        />
      </div>

      <DataTable
        rows={suppliers}
        columns={columns}
        rowKey={(row) => row.id}
        searchText={(row) => `${row.name} ${row.type} ${row.place} ${row.crops.join(" ")}`}
        searchPlaceholder="Search supplier, place or crop"
        filters={[
          {
            key: "type",
            label: "types",
            options: [
              { value: "Farmer", label: "Farmer" },
              { value: "FPO", label: "FPO" },
              { value: "Trader", label: "Trader" },
            ],
            getValue: (row) => row.type,
          },
        ]}
        exportName="buyer-suppliers"
        empty={{
          title: "No suppliers yet",
          body: "Add farmers, FPOs or traders you source from to track their reliability.",
          action: (
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> Add supplier
            </Button>
          ),
        }}
      />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="text-[12.5px] text-muted">
          Looking for new sources? Discover verified suppliers through live lot listings.
        </p>
        <Button size="sm" variant="secondary" onClick={() => navigate("/buyer/market")}>
          Open marketplace
        </Button>
      </Card>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Add supplier"
        subtitle="Suppliers you add start with pending KYC and become available for quick reorders."
      >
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
          <Button type="submit" full size="lg">
            Save supplier
          </Button>
        </form>
      </Sheet>
    </Page>
  );
}
