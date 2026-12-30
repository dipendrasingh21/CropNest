import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  MapPin,
  Search,
  ShieldCheck,
  Snowflake,
  Star,
  Warehouse,
} from "lucide-react";
import {
  formatInr,
  mockStorageFacilities,
  type CropNestStorageFacility,
  type StorageKind,
} from "@/data/mockCropNest";

type FacilityFilter = "all" | StorageKind | "budget";

interface FindNearbyStorageProps {
  onBook?: (facilityId: string) => void;
}

const filters: { id: FacilityFilter; label: string }[] = [
  { id: "all", label: "All facilities" },
  { id: "cold", label: "Cold storage" },
  { id: "dry", label: "Dry warehouse" },
  { id: "budget", label: "Under ₹0.75/kg/day" },
];

export function FindNearbyStorage({ onBook }: FindNearbyStorageProps) {
  const [activeFilter, setActiveFilter] = useState<FacilityFilter>("all");
  const [search, setSearch] = useState("");

  const facilities = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return mockStorageFacilities.filter((facility) => {
      const matchesFilter =
        activeFilter === "all" ||
        (activeFilter === "budget"
          ? facility.ratePerKgPerDay < 0.75
          : facility.kind === activeFilter);
      const matchesSearch =
        !query ||
        `${facility.name} ${facility.city} ${facility.state} ${facility.highlights.join(" ")}`
          .toLocaleLowerCase()
          .includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [activeFilter, search]);

  return (
    <main className="min-h-screen bg-[#f5f7f1] text-[#20372c]">
      <div className="mx-auto min-h-screen max-w-md bg-[#fbfcf8] shadow-sm">
        <header className="px-5 pb-5 pt-8">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#607267]">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e7f1e8] text-[#1c6745]">
                <MapPin size={18} aria-hidden="true" />
              </span>
              <span>
                <span className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[#839187]">
                  Your location
                </span>
                Mathura, Uttar Pradesh
              </span>
            </div>
            <button
              type="button"
              className="rounded-full border border-[#dce8dd] bg-white px-3 py-2 text-xs font-semibold text-[#236343] transition hover:bg-[#f0f7f0]"
            >
              Change
            </button>
          </div>

          <p className="m-0 mb-2 text-xs font-bold uppercase tracking-[0.17em] text-[#bc6b3d]">
            Store it fresh
          </p>
          <h1 className="m-0 text-[29px] font-bold leading-[1.12] tracking-[-0.04em] text-[#173b2b]">
            Find nearby
            <br />
            storage
          </h1>
          <p className="m-0 mt-2 text-sm leading-5 text-[#718076]">
            Trusted spaces for your harvest, right around the corner.
          </p>

          <label className="mt-5 flex h-12 items-center gap-3 rounded-2xl border border-[#e1e9df] bg-white px-4 shadow-[0_4px_16px_rgba(31,66,43,0.04)] focus-within:border-[#6a9b75]">
            <Search className="shrink-0 text-[#819086]" size={18} aria-hidden="true" />
            <span className="sr-only">Search facilities or crops</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by facility, crop or place"
              className="min-w-0 flex-1 bg-transparent text-sm text-[#253e31] outline-none placeholder:text-[#9aa79e]"
            />
          </label>
        </header>

        <section aria-label="Storage type filters" className="pb-5">
          <div className="scrollbar-none flex gap-2 overflow-x-auto px-5 pb-1">
            {filters.map((filter) => {
              const selected = activeFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveFilter(filter.id)}
                  className={`shrink-0 rounded-full border px-4 py-2.5 text-xs font-semibold transition ${
                    selected
                      ? "border-[#1f6545] bg-[#1f6545] text-white shadow-[0_4px_10px_rgba(31,101,69,0.16)]"
                      : "border-[#dce6db] bg-white text-[#637267] hover:border-[#a8c6aa]"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="px-5 pb-8" aria-labelledby="facilities-heading">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2
                id="facilities-heading"
                className="m-0 text-lg font-bold tracking-[-0.02em] text-[#20392c]"
              >
                Available near you
              </h2>
              <p className="m-0 mt-0.5 text-xs text-[#829087]">
                {facilities.length} {facilities.length === 1 ? "facility" : "facilities"} found
              </p>
            </div>
            <span className="flex items-center gap-1.5 pb-1 text-xs font-medium text-[#748379]">
              <span className="h-2 w-2 rounded-full bg-[#4f9b63]" />
              Live availability
            </span>
          </div>

          {facilities.length > 0 ? (
            <div className="space-y-3.5">
              {facilities.map((facility) => (
                <FacilityCard key={facility.id} facility={facility} onBook={onBook} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-[#d8e3d8] bg-white px-5 py-10 text-center">
              <Warehouse className="mx-auto text-[#91a697]" size={26} aria-hidden="true" />
              <h3 className="m-0 mt-3 font-semibold text-[#294535]">No storage found</h3>
              <p className="m-0 mt-1 text-sm text-[#78877d]">Try a different search or filter.</p>
              <button
                type="button"
                onClick={() => {
                  setActiveFilter("all");
                  setSearch("");
                }}
                className="mt-4 text-sm font-semibold text-[#1f6545] underline underline-offset-4"
              >
                Clear filters
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function FacilityCard({
  facility,
  onBook,
}: {
  facility: CropNestStorageFacility;
  onBook?: (facilityId: string) => void;
}) {
  const isCold = facility.kind === "cold";
  const capacityUsed = Math.round(
    ((facility.totalCapacityTonnes - facility.availableCapacityTonnes) /
      facility.totalCapacityTonnes) *
      100,
  );

  return (
    <article className="overflow-hidden rounded-[22px] border border-[#e2eae0] bg-white shadow-[0_5px_18px_rgba(36,66,44,0.045)]">
      <div className="flex items-start gap-3.5 p-4 pb-3">
        <div
          className={`grid h-[50px] w-[50px] shrink-0 place-items-center rounded-2xl ${
            isCold ? "bg-[#e8f3f3] text-[#367c7a]" : "bg-[#f7efdf] text-[#a57836]"
          }`}
        >
          {isCold ? (
            <Snowflake size={24} strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <Warehouse size={23} strokeWidth={1.8} aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="m-0 text-[15px] font-bold leading-5 tracking-[-0.015em] text-[#20392c]">
              {facility.name}
            </h3>
            {facility.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf5eb] px-2 py-0.5 text-[10px] font-bold text-[#347448]">
                <ShieldCheck size={11} aria-hidden="true" />
                Verified
              </span>
            )}
          </div>
          <p className="m-0 mt-1.5 flex items-center gap-1 text-xs text-[#78867d]">
            <MapPin size={13} aria-hidden="true" />
            {facility.city}, {facility.state}
            <span className="mx-0.5 text-[#b9c3bb]">·</span>
            {facility.distanceKm.toFixed(1)} km away
          </p>
        </div>
      </div>

      <div className="mx-4 flex items-center gap-2 border-y border-[#edf1eb] py-3">
        <span
          className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
            isCold ? "bg-[#eef7f6] text-[#397c79]" : "bg-[#faf4e8] text-[#98713b]"
          }`}
        >
          {isCold ? "Cold storage" : "Dry warehouse"}
        </span>
        {facility.temperatureRange && (
          <span className="text-xs font-medium text-[#75847a]">{facility.temperatureRange}</span>
        )}
        <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-[#4d5d52]">
          <Star size={13} className="fill-[#e9a845] text-[#e9a845]" aria-hidden="true" />
          {facility.rating.toFixed(1)}
          <span className="font-normal text-[#9aa49d]">({facility.reviewCount})</span>
        </span>
      </div>

      <div className="px-4 pb-4 pt-3">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-[#66776b]">Available capacity</span>
          <span className="font-bold text-[#315c3e]">
            {facility.availableCapacityTonnes} of {facility.totalCapacityTonnes} tonnes
          </span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-[#edf2eb]"
          role="progressbar"
          aria-label={`${facility.name} capacity in use`}
          aria-valuenow={capacityUsed}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full rounded-full bg-[#78a96d]" style={{ width: `${capacityUsed}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {facility.highlights.map((highlight) => (
            <span
              key={highlight}
              className="inline-flex items-center gap-1 rounded-full bg-[#f6f8f3] px-2.5 py-1 text-[10px] font-medium text-[#748277]"
            >
              <Check size={11} aria-hidden="true" />
              {highlight}
            </span>
          ))}
        </div>
        <div className="mt-4 flex items-end justify-between border-t border-[#edf1eb] pt-3.5">
          <p className="m-0">
            <span className="text-lg font-bold tracking-[-0.03em] text-[#245d3e]">
              {formatInr(facility.ratePerKgPerDay, 2)}
            </span>
            <span className="ml-1 text-[11px] text-[#849087]">/ kg / day</span>
          </p>
          <button
            type="button"
            onClick={() => onBook?.(facility.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f6545] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#174f36] focus:outline-none focus:ring-2 focus:ring-[#75a985] focus:ring-offset-2"
          >
            Book storage
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

export default FindNearbyStorage;
