import { useMemo, useState } from "react";
import { MapPin, Snowflake, Star, Warehouse } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Progress,
  SelectInput,
  Sheet,
  TextInput,
  type BadgeTone,
} from "../../components/ui";
import { TODAY } from "../../data/mock";
import { addDays, cropImage, formatINR, formatQty, shortDate } from "../../lib/format";
import { useStore } from "../../store/store";
import type { BookingStatus, StorageFacility } from "../../types";

const bookingMeta: Record<BookingStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Pending approval", tone: "warning" },
  active: { label: "Active", tone: "success" },
  declined: { label: "Declined", tone: "danger" },
  completed: { label: "Completed", tone: "neutral" },
};

const durationOptions = [1, 2, 3, 4, 6];

export function FarmerStorage() {
  const navigate = useNavigate();
  const { lots, bookings, facilities, bookStorage, toast } = useStore();
  const [selected, setSelected] = useState<StorageFacility | null>(null);
  const [lotId, setLotId] = useState("");
  const [qty, setQty] = useState("");
  const [months, setMonths] = useState("2");
  const [error, setError] = useState("");

  const myBookings = useMemo(() => bookings.filter((item) => item.mine), [bookings]);
  const myLots = useMemo(() => lots.filter((lot) => lot.mine && lot.status !== "sold"), [lots]);
  const activeCount = myBookings.filter((item) => item.status === "active").length;

  const openFacility = (facility: StorageFacility) => {
    setSelected(facility);
    const firstLot = myLots.find((lot) => lot.status === "ready") ?? myLots[0];
    setLotId(firstLot?.id ?? "");
    setQty(firstLot ? String(firstLot.qtyQuintal) : "");
    setMonths("2");
    setError("");
  };

  const selectedLot = myLots.find((lot) => lot.id === lotId);
  const rate = selected?.ratePerQuintalMonth ?? 0;
  const monthCount = Number(months);
  const qtyNumber = Number(qty);
  const estimate = Number.isFinite(qtyNumber) && qtyNumber > 0 ? qtyNumber * rate * monthCount : 0;

  const submit = () => {
    if (!selected) return;
    if (!selectedLot) {
      setError("Pick which produce lot you want to store");
      return;
    }
    if (!Number.isFinite(qtyNumber) || qtyNumber <= 0) {
      setError("Enter a storage quantity above 0 qtl");
      return;
    }
    if (qtyNumber > selected.availableQuintal) {
      setError(`Only ${formatQty(selected.availableQuintal)} is free at this facility`);
      return;
    }
    const booking = bookStorage({
      facilityId: selected.id,
      lotId: selectedLot.id,
      crop: selectedLot.crop,
      qtyQuintal: qtyNumber,
      fromDate: TODAY,
      toDate: addDays(TODAY, monthCount * 30),
    });
    toast(`Booking ${booking?.id ?? ""} sent to ${selected.name}`);
    setSelected(null);
  };

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-[22px] font-bold tracking-tight">Storage</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Verified warehouses near Chhata, Mathura · {activeCount} active bookings
        </p>
      </div>

      <section>
        <h2 className="text-[15px] font-bold tracking-tight">My storage bookings</h2>
        {myBookings.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              icon={<Snowflake className="h-5 w-5" />}
              title="No bookings yet"
              body="Book a chamber below and it will show up here with its approval status."
            />
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-2.5">
            {myBookings.map((booking) => {
              const meta = bookingMeta[booking.status];
              return (
                <Card key={booking.id} className="p-3.5">
                  <div className="flex items-center gap-3">
                    <img
                      src={cropImage(booking.crop)}
                      alt={booking.crop}
                      className="h-12 w-12 shrink-0 rounded-2xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-bold capitalize">
                        {booking.crop} · {formatQty(booking.qtyQuintal)}
                      </p>
                      <p className="truncate text-[11.5px] text-muted">{booking.facilityName}</p>
                    </div>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  <div className="tnum mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11.5px] font-medium text-muted">
                    <span>
                      {shortDate(booking.fromDate)} – {shortDate(booking.toDate)}
                    </span>
                    <span className="font-bold text-ink">{formatINR(booking.amount)}</span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-6">
        <h2 className="text-[15px] font-bold tracking-tight">Available facilities</h2>
        <div className="mt-3 flex flex-col gap-3">
          {facilities.map((facility) => {
            const usedPct = Math.round(
              ((facility.totalQuintal - facility.availableQuintal) / facility.totalQuintal) * 100,
            );
            return (
              <Card key={facility.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-[14px] font-bold">{facility.name}</h3>
                    <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-muted">
                      <MapPin className="h-3 w-3 shrink-0" /> {facility.address},{" "}
                      {facility.district}
                    </p>
                  </div>
                  <Badge tone="brand">
                    <Star className="h-3 w-3 fill-current" /> {facility.rating}
                  </Badge>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge tone="info">{facility.tempRange}</Badge>
                  <Badge tone="neutral">{facility.distanceKm} km away</Badge>
                  <Badge tone="accent">{formatINR(facility.ratePerQuintalMonth)}/qtl/mo</Badge>
                </div>

                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11.5px] font-medium text-muted">
                    <span>Occupancy</span>
                    <span className="tnum font-bold text-ink">{usedPct}%</span>
                  </div>
                  <div className="mt-1.5">
                    <Progress value={usedPct} />
                  </div>
                  <p className="tnum mt-1.5 text-[11.5px] text-muted">
                    {formatQty(facility.availableQuintal)} free of{" "}
                    {formatQty(facility.totalQuintal)}
                  </p>
                </div>

                <div className="mt-3.5 flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/farmer/storage/${facility.id}`)}
                  >
                    View details
                  </Button>
                  <Button
                    full
                    size="sm"
                    onClick={() => openFacility(facility)}
                    disabled={facility.availableQuintal <= 0}
                  >
                    <Warehouse className="h-4 w-4" /> Book storage
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <Sheet
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.name ?? "Book storage"}
        subtitle="Booking requests are simulated and shared with the storage owner workspace."
      >
        {selected ? (
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center gap-3 rounded-2xl bg-surface2 p-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-brand shadow-card dark:text-mintStrong">
                <Snowflake className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-bold">
                  {selected.tempRange} · {formatINR(selected.ratePerQuintalMonth)}/qtl/month
                </p>
                <p className="tnum truncate text-[11.5px] text-muted">
                  {formatQty(selected.availableQuintal)} free · {selected.distanceKm} km away
                </p>
              </div>
            </div>

            <Field label="Produce lot">
              <SelectInput
                value={lotId}
                onChange={(event) => {
                  setLotId(event.target.value);
                  const lot = myLots.find((item) => item.id === event.target.value);
                  if (lot) setQty(String(lot.qtyQuintal));
                  setError("");
                }}
              >
                {myLots.length === 0 ? <option value="">No lots available</option> : null}
                {myLots.map((lot) => (
                  <option key={lot.id} value={lot.id}>
                    {lot.id} · {lot.crop} · {formatQty(lot.qtyQuintal)}
                  </option>
                ))}
              </SelectInput>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Quantity (qtl)">
                <TextInput
                  value={qty}
                  onChange={(event) => {
                    setQty(event.target.value);
                    setError("");
                  }}
                  inputMode="numeric"
                  placeholder="420"
                />
              </Field>
              <Field label="Duration">
                <SelectInput value={months} onChange={(event) => setMonths(event.target.value)}>
                  {durationOptions.map((count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? "month" : "months"}
                    </option>
                  ))}
                </SelectInput>
              </Field>
            </div>

            <div className="rounded-2xl border border-line bg-surface2/60 p-3.5">
              <div className="flex items-center justify-between text-[12px] font-medium text-muted">
                <span>Storage window</span>
                <span className="tnum font-semibold text-ink">
                  {shortDate(TODAY)} – {shortDate(addDays(TODAY, monthCount * 30))}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[12px] font-medium text-muted">
                <span>Estimated amount</span>
                <span className="tnum text-[16px] font-bold text-ink">{formatINR(estimate)}</span>
              </div>
              <p className="mt-1.5 text-[11px] text-muted">
                Payable after the storage owner approves · payment simulated
              </p>
            </div>

            {error ? <p className="text-[12px] font-medium text-danger">{error}</p> : null}

            <Button full size="lg" onClick={submit}>
              Send booking request
            </Button>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
