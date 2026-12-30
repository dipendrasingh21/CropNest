import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Info,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Snowflake,
  Warehouse,
} from "lucide-react";
import {
  formatInr,
  mockCropOptions,
  mockStorageFacilities,
  type StorageBookingDraft,
} from "@/data/mockCropNest";

interface BookStorageProps {
  facilityId?: string;
  onBack?: () => void;
  onSubmit?: (booking: StorageBookingDraft) => void;
}

function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, days: number): Date {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate;
}

function countDays(startDate: string, endDate: string): number {
  if (!startDate || !endDate) return 0;
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000));
}

export function BookStorage({
  facilityId = mockStorageFacilities[0].id,
  onBack,
  onSubmit,
}: BookStorageProps) {
  const facility =
    mockStorageFacilities.find((item) => item.id === facilityId) ?? mockStorageFacilities[0];
  const today = useMemo(() => new Date(), []);
  const [cropId, setCropId] = useState(mockCropOptions[0].id);
  const [quantity, setQuantity] = useState("0.5");
  const [startDate, setStartDate] = useState(() => toDateInputValue(addDays(today, 1)));
  const [endDate, setEndDate] = useState(() => toDateInputValue(addDays(today, 15)));
  const [submitted, setSubmitted] = useState(false);

  const quantityTonnes = Number(quantity);
  const durationDays = countDays(startDate, endDate);
  const quantityKg = quantityTonnes * 1000;
  const estimatedTotal =
    quantityKg > 0 && durationDays > 0 ? quantityKg * facility.ratePerKgPerDay * durationDays : 0;
  const selectedCrop = mockCropOptions.find((crop) => crop.id === cropId) ?? mockCropOptions[0];
  const hasValidDates = durationDays > 0;
  const canSubmit =
    quantityTonnes > 0 && quantityTonnes <= selectedCrop.availableTonnes && hasValidDates;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;

    const draft: StorageBookingDraft = {
      facilityId: facility.id,
      cropId,
      quantityTonnes,
      startDate,
      endDate,
      durationDays,
      estimatedTotal,
    };
    onSubmit?.(draft);
    setSubmitted(true);
  }

  return (
    <main className="min-h-screen bg-[#f5f7f1] text-[#20372c]">
      <div className="mx-auto min-h-screen max-w-md bg-[#fbfcf8] shadow-sm">
        <header className="px-5 pb-5 pt-7">
          <div className="mb-5 flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="grid h-10 w-10 place-items-center rounded-full border border-[#e1e9df] bg-white text-[#52695a] transition hover:bg-[#f4f8f2]"
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <span className="text-sm font-semibold text-[#53675a]">Storage booking</span>
            <span className="ml-auto rounded-full bg-[#eaf3e9] px-3 py-1.5 text-[11px] font-bold text-[#337249]">
              Booking details
            </span>
          </div>
          <p className="m-0 mb-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#bd7148]">
            Keep your harvest safe
          </p>
          <h1 className="m-0 text-[27px] font-bold leading-tight tracking-[-0.04em] text-[#173b2b]">
            Book your storage
          </h1>
          <p className="m-0 mt-1.5 text-sm text-[#77857b]">
            Add your crop and dates to see an estimate.
          </p>
        </header>

        <form onSubmit={handleSubmit}>
          <section className="px-5" aria-labelledby="facility-summary-title">
            <div className="rounded-[22px] border border-[#dfe9df] bg-white p-4 shadow-[0_5px_18px_rgba(36,66,44,0.04)]">
              <div className="flex items-start gap-3">
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${
                    facility.kind === "cold"
                      ? "bg-[#e8f3f3] text-[#367c7a]"
                      : "bg-[#f7efdf] text-[#a57836]"
                  }`}
                >
                  {facility.kind === "cold" ? (
                    <Snowflake size={22} aria-hidden="true" />
                  ) : (
                    <Warehouse size={21} aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h2
                      id="facility-summary-title"
                      className="m-0 truncate text-sm font-bold text-[#223c2e]"
                    >
                      {facility.name}
                    </h2>
                    {facility.verified && (
                      <ShieldCheck
                        className="shrink-0 text-[#438453]"
                        size={15}
                        aria-label="Verified facility"
                      />
                    )}
                  </div>
                  <p className="m-0 mt-1 flex items-center gap-1 text-xs text-[#7d8a80]">
                    <MapPin size={12} aria-hidden="true" />
                    {facility.city}, {facility.state}
                    <span className="mx-0.5">·</span>
                    {facility.temperatureRange ?? "Dry storage"}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#edf1eb] pt-3">
                <span className="text-xs font-medium text-[#78867c]">Storage rate</span>
                <span className="text-sm font-bold text-[#2e6844]">
                  {formatInr(facility.ratePerKgPerDay, 2)}
                  <span className="ml-1 text-[11px] font-medium text-[#839086]">/ kg / day</span>
                </span>
              </div>
            </div>
          </section>

          <section className="space-y-4 px-5 pb-6 pt-6" aria-label="Booking details">
            <div>
              <label htmlFor="booking-crop" className="mb-2 block text-xs font-bold text-[#41584a]">
                What are you storing?
              </label>
              <div className="relative">
                <select
                  id="booking-crop"
                  value={cropId}
                  onChange={(event) => {
                    setCropId(event.target.value);
                    setSubmitted(false);
                  }}
                  className="h-12 w-full appearance-none rounded-xl border border-[#dfe8df] bg-white px-3.5 pr-10 text-sm font-medium text-[#304638] outline-none transition focus:border-[#72a27a] focus:ring-2 focus:ring-[#e2f0e3]"
                >
                  {mockCropOptions.map((crop) => (
                    <option key={crop.id} value={crop.id}>
                      {crop.name} · {crop.availableTonnes} tonnes in your harvest
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#829087]"
                  size={17}
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="booking-quantity" className="text-xs font-bold text-[#41584a]">
                  How much?
                </label>
                <span className="text-[11px] font-medium text-[#869188]">
                  Up to {selectedCrop.availableTonnes} tonnes
                </span>
              </div>
              <div className="flex h-12 items-center rounded-xl border border-[#dfe8df] bg-white px-3.5 transition focus-within:border-[#72a27a] focus-within:ring-2 focus-within:ring-[#e2f0e3]">
                <input
                  id="booking-quantity"
                  type="number"
                  min="0.1"
                  max={selectedCrop.availableTonnes}
                  step="0.1"
                  required
                  value={quantity}
                  onChange={(event) => {
                    setQuantity(event.target.value);
                    setSubmitted(false);
                  }}
                  className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#304638] outline-none"
                />
                <span className="border-l border-[#e8eee7] pl-3 text-xs font-semibold text-[#758279]">
                  tonnes
                </span>
              </div>
              <p className="m-0 mt-1.5 text-[11px] text-[#859187]">
                That’s {quantityKg > 0 ? quantityKg.toLocaleString("en-IN") : "0"} kg
              </p>
              {quantityTonnes > selectedCrop.availableTonnes && (
                <p className="m-0 mt-1 text-[11px] font-medium text-[#b54a3a]" role="alert">
                  Your harvest has up to {selectedCrop.availableTonnes} tonnes of{" "}
                  {selectedCrop.name.toLowerCase()}.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="booking-start-date"
                  className="mb-2 block text-xs font-bold text-[#41584a]"
                >
                  Start date
                </label>
                <div className="relative">
                  <CalendarDays
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#849188]"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-start-date"
                    type="date"
                    required
                    min={toDateInputValue(today)}
                    value={startDate}
                    onChange={(event) => {
                      setStartDate(event.target.value);
                      setSubmitted(false);
                    }}
                    className="h-12 w-full rounded-xl border border-[#dfe8df] bg-white pl-9 pr-2 text-xs font-medium text-[#40574a] outline-none focus:border-[#72a27a] focus:ring-2 focus:ring-[#e2f0e3]"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="booking-end-date"
                  className="mb-2 block text-xs font-bold text-[#41584a]"
                >
                  End date
                </label>
                <div className="relative">
                  <CalendarDays
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#849188]"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-end-date"
                    type="date"
                    required
                    min={startDate || toDateInputValue(today)}
                    value={endDate}
                    onChange={(event) => {
                      setEndDate(event.target.value);
                      setSubmitted(false);
                    }}
                    className="h-12 w-full rounded-xl border border-[#dfe8df] bg-white pl-9 pr-2 text-xs font-medium text-[#40574a] outline-none focus:border-[#72a27a] focus:ring-2 focus:ring-[#e2f0e3]"
                  />
                </div>
              </div>
            </div>
            {!hasValidDates && startDate && endDate && (
              <p className="m-0 text-xs font-medium text-[#b54a3a]" role="alert">
                End date must be after the start date.
              </p>
            )}
          </section>

          <section className="px-5 pb-5" aria-labelledby="booking-summary-title">
            <div className="rounded-[22px] border border-[#e2eadf] bg-[#f3f7ef] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 id="booking-summary-title" className="m-0 text-sm font-bold text-[#2b4634]">
                  Booking summary
                </h2>
                <PackageCheck size={17} className="text-[#5e8a61]" aria-hidden="true" />
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-3 text-[#718075]">
                  <span className="inline-flex items-center gap-1.5">
                    <PackageCheck size={13} aria-hidden="true" />
                    {selectedCrop.name} · {quantityKg > 0 ? quantityKg.toLocaleString("en-IN") : 0}{" "}
                    kg
                  </span>
                  <span className="shrink-0">{quantityTonnes || 0} tonnes</span>
                </div>
                <div className="flex justify-between text-[#718075]">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 size={13} aria-hidden="true" />
                    Storage duration
                  </span>
                  <span>
                    {durationDays} {durationDays === 1 ? "day" : "days"}
                  </span>
                </div>
                <div className="flex justify-between text-[#718075]">
                  <span>Rate</span>
                  <span>{formatInr(facility.ratePerKgPerDay, 2)} / kg / day</span>
                </div>
              </div>
              <div className="mt-3.5 flex items-end justify-between border-t border-[#dfe8dc] pt-3">
                <div>
                  <p className="m-0 text-[11px] font-medium text-[#748177]">Estimated total</p>
                  <p className="m-0 mt-0.5 text-[10px] text-[#97a199]">
                    Taxes, if applicable, shown at confirmation
                  </p>
                </div>
                <span className="text-xl font-bold tracking-[-0.035em] text-[#205d3b]">
                  {formatInr(estimatedTotal)}
                </span>
              </div>
            </div>
            <p className="m-0 mt-3 flex items-start gap-2 px-1 text-[11px] leading-4 text-[#829087]">
              <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              Final charges are confirmed by the facility before your booking is accepted.
            </p>
          </section>

          <div className="sticky bottom-0 border-t border-[#e8eee6] bg-[#fbfcf8]/95 px-5 pb-5 pt-3 backdrop-blur">
            {submitted && (
              <p
                role="status"
                className="m-0 mb-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#327147]"
              >
                <CheckCircle2 size={15} aria-hidden="true" />
                Demo booking request prepared
              </p>
            )}
            <button
              type="submit"
              disabled={!canSubmit}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1f6545] text-sm font-bold text-white shadow-[0_7px_16px_rgba(31,101,69,0.17)] transition hover:bg-[#174f36] focus:outline-none focus:ring-2 focus:ring-[#75a985] focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#afbeb1] disabled:shadow-none"
            >
              Request storage
              <span className="font-semibold text-white/80">·</span>
              {formatInr(estimatedTotal)}
            </button>
            <p className="m-0 mt-2 text-center text-[10px] font-medium text-[#8d9990]">
              No payment is collected at this step
            </p>
          </div>
        </form>
      </div>
    </main>
  );
}

export default BookStorage;
