import { useMemo, useState } from "react";
import { Heart, Search, SlidersHorizontal } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ProduceCard } from "../../components/LotCard";
import { Button, Chip, EmptyState, SelectInput, TextInput } from "../../components/ui";
import { cropKeys, crops } from "../../data/mock";
import { useStore } from "../../store/store";
import type { CropKey } from "../../types";

type SortKey = "newest" | "priceLow" | "priceHigh" | "qty";

export function BuyerMarket() {
  const navigate = useNavigate();
  const { lots, savedLotIds, toggleSaved } = useStore();
  const [search, setSearch] = useState("");
  const [crop, setCrop] = useState<CropKey | "all">("all");
  const [savedOnly, setSavedOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("newest");

  const marketLots = useMemo(() => lots.filter((lot) => lot.status !== "sold"), [lots]);
  const query = search.trim().toLowerCase();

  const filtered = marketLots
    .filter((lot) => {
      const matchesCrop = crop === "all" || lot.crop === crop;
      const matchesQuery =
        !query ||
        lot.crop.includes(query) ||
        lot.variety.toLowerCase().includes(query) ||
        lot.district.toLowerCase().includes(query) ||
        lot.id.toLowerCase().includes(query);
      const matchesSaved = !savedOnly || savedLotIds.includes(lot.id);
      return matchesCrop && matchesQuery && matchesSaved;
    })
    .sort((a, b) => {
      if (sort === "priceLow") return a.pricePerQuintal - b.pricePerQuintal;
      if (sort === "priceHigh") return b.pricePerQuintal - a.pricePerQuintal;
      if (sort === "qty") return b.qtyQuintal - a.qtyQuintal;
      return b.harvestDate.localeCompare(a.harvestDate);
    });

  const savedResults = filtered.filter((lot) => savedLotIds.includes(lot.id));
  const hasActiveFilters = crop !== "all" || savedOnly || query.length > 0;

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-[22px] font-bold tracking-tight">Marketplace</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Verified lots from Mathura, Agra &amp; nearby mandis
        </p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <TextInput
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search crop, variety, district"
          aria-label="Search marketplace"
          className="pl-10"
        />
      </div>

      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={crop === "all"} onClick={() => setCrop("all")}>
          All crops
        </Chip>
        {cropKeys.map((key) => (
          <Chip key={key} active={crop === key} onClick={() => setCrop(key)}>
            {crops[key].label}
          </Chip>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Chip active={savedOnly} onClick={() => setSavedOnly((value) => !value)}>
          <Heart className={`h-3.5 w-3.5 ${savedOnly ? "fill-current" : ""}`} /> Saved
        </Chip>
        <div className="relative ml-auto w-[164px]">
          <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <SelectInput
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            aria-label="Sort lots"
            className="h-10 rounded-full py-0 pl-9 pr-3 text-[12px] font-semibold leading-6"
          >
            <option value="newest">Newest first</option>
            <option value="priceLow">Price: low to high</option>
            <option value="priceHigh">Price: high to low</option>
            <option value="qty">Largest quantity</option>
          </SelectInput>
        </div>
      </div>

      <p className="tnum mt-4 text-[12px] font-medium text-muted">
        {filtered.length} {filtered.length === 1 ? "lot" : "lots"} found
        {savedResults.length > 0 ? ` · ${savedResults.length} saved` : ""}
      </p>

      {filtered.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No lots match your filters"
            body="Try a different crop, clear the saved-only filter or search another district."
            action={
              hasActiveFilters ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setCrop("all");
                    setSavedOnly(false);
                  }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          {filtered.map((lot) => (
            <div key={lot.id} className="relative">
              <ProduceCard lot={lot} onSelect={() => navigate(`/buyer/lots/${lot.id}`)} />
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  toggleSaved(lot.id);
                }}
                aria-label={
                  savedLotIds.includes(lot.id) ? "Remove from saved lots" : "Save this lot"
                }
                aria-pressed={savedLotIds.includes(lot.id)}
                className="absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full bg-surface/95 text-brand shadow-card transition active:scale-90 dark:text-mintStrong"
              >
                <Heart
                  className={`h-4 w-4 ${savedLotIds.includes(lot.id) ? "fill-current text-danger" : ""}`}
                />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
