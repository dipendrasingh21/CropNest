import { CalendarDays, MapPin, Search, Snowflake, Star, Warehouse } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Progress,
  SelectInput,
  TextInput,
} from "../../components/ui";
import { crops, pricingRows, TODAY } from "../../data/mock";
import { formatDate, formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import type { Booking, BookingStatus } from "../../types";
import { DataTable, type DataColumn } from "./DataTable";
import { DetailSection, InfoGrid, Timeline } from "./Detail";
import { FormFields, useForm, type FormField } from "./Form";
import { Page } from "./Page";

export const bookingStatusTone: Record<BookingStatus, "warning" | "success" | "danger" | "info"> = {
  pending: "warning",
  active: "success",
  declined: "danger",
  completed: "info",
};

function facilityUtilization(total: number, available: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round(((total - available) / total) * 100)));
}

/* --------------------------- Storage discovery (FPO) -------------------------- */

export function StorageDiscoveryScreen({ basePath }: { basePath: string }) {
  const navigate = useNavigate();
  const { facilities } = useStore();
  const [query, setQuery] = useState("");
  const [cropFilter, setCropFilter] = useState("all");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return facilities.filter((facility) => {
      const matchesCrop = cropFilter === "all" || (facility.crops as string[]).includes(cropFilter);
      const haystack =
        `${facility.name} ${facility.district} ${facility.address} ${facility.crops.join(" ")}`.toLowerCase();
      return matchesCrop && (!needle || haystack.includes(needle));
    });
  }, [facilities, query, cropFilter]);

  return (
    <Page
      title="Storage discovery"
      subtitle="Verified cold storages and warehouses near your aggregation centre. Compare rates, temperature and free capacity."
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <TextInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search facility, district or crop"
            aria-label="Search storage facilities"
            className="pl-10"
          />
        </div>
        <SelectInput
          value={cropFilter}
          onChange={(event) => setCropFilter(event.target.value)}
          aria-label="Filter by crop"
          className="sm:w-56"
        >
          <option value="all">All crops</option>
          {Object.entries(crops).map(([key, crop]) => (
            <option key={key} value={key}>
              {crop.label}
            </option>
          ))}
        </SelectInput>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Warehouse className="h-5 w-5" />}
          title="No storage matches"
          body="Try another crop or clear the search to see all facilities."
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setQuery("");
                setCropFilter("all");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((facility) => {
            const usedPct = facilityUtilization(facility.totalQuintal, facility.availableQuintal);
            return (
              <Card key={facility.id} className="flex flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
                      <Snowflake className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-[14px] font-bold">{facility.name}</h3>
                      <p className="flex items-center gap-1 text-[11.5px] text-muted">
                        <MapPin className="h-3 w-3" /> {facility.district} · {facility.distanceKm}{" "}
                        km
                      </p>
                    </div>
                  </div>
                  <Badge tone="accent">
                    <Star className="h-3 w-3" /> {facility.rating.toFixed(1)}
                  </Badge>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
                  <div className="rounded-2xl bg-surface2/70 p-2.5">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      Available
                    </p>
                    <p className="tnum mt-1 text-[14px] font-bold">
                      {formatQty(facility.availableQuintal)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-surface2/70 p-2.5">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      Rate
                    </p>
                    <p className="tnum mt-1 text-[14px] font-bold">
                      {formatINR(facility.ratePerQuintalMonth)}/qtl
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11.5px] text-muted">
                    <span>Occupancy</span>
                    <span className="tnum font-semibold text-ink">{usedPct}%</span>
                  </div>
                  <div className="mt-1.5">
                    <Progress value={usedPct} />
                  </div>
                </div>

                <p className="mt-3 text-[11.5px] text-muted">
                  {facility.tempRange} · {facility.chambers.length} chambers · supports{" "}
                  {facility.crops.map((crop) => crops[crop].label).join(", ")}
                </p>

                <div className="mt-3 flex items-center justify-end gap-2 border-t border-line/60 pt-3">
                  <Button
                    size="sm"
                    onClick={() => navigate(`${basePath}/storage/${facility.id}/book`)}
                  >
                    Book storage
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </Page>
  );
}

/* ------------------------------ Facility details ------------------------------ */

export function FacilityDetailsScreen({ basePath }: { basePath: string }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { facilities } = useStore();
  const facility = facilities.find((item) => item.id === id);

  if (!facility) {
    return (
      <Page
        title="Facility not found"
        extraCrumbs={[{ label: "Storage", to: `${basePath}/storage` }]}
      >
        <EmptyState
          icon={<Warehouse className="h-5 w-5" />}
          title="We couldn't find that facility"
          body="The storage facility may have been removed."
          action={
            <Button size="sm" onClick={() => navigate(`${basePath}/storage`)}>
              Back to storage
            </Button>
          }
        />
      </Page>
    );
  }

  const usedPct = facilityUtilization(facility.totalQuintal, facility.availableQuintal);

  return (
    <Page
      title={facility.name}
      subtitle={`${facility.address}, ${facility.district} · ${facility.distanceKm} km away`}
      extraCrumbs={[{ label: "Storage", to: `${basePath}/storage` }, { label: facility.name }]}
      action={
        <Button size="sm" onClick={() => navigate(`${basePath}/storage/${facility.id}/book`)}>
          <CalendarDays className="h-4 w-4" /> Book storage
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
                <Snowflake className="h-6 w-6" />
              </span>
              <div>
                <p className="text-[15px] font-bold">{facility.name}</p>
                <p className="text-[12.5px] text-muted">
                  {facility.tempRange} · {facility.chambers.length} chambers ·{" "}
                  {facility.rating.toFixed(1)} rating
                </p>
              </div>
            </div>
            <Badge tone={facility.availableQuintal > 0 ? "success" : "danger"}>
              {facility.availableQuintal > 0 ? "Accepting bookings" : "Full"}
            </Badge>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-muted">Occupancy</span>
              <span className="tnum font-semibold">
                {formatQty(facility.totalQuintal - facility.availableQuintal)} of{" "}
                {formatQty(facility.totalQuintal)} · {usedPct}%
              </span>
            </div>
            <div className="mt-2">
              <Progress value={usedPct} />
            </div>
          </div>

          <div className="mt-5">
            <h2 className="mb-2 text-[13px] font-bold">Chambers</h2>
            <div className="flex flex-col gap-2.5">
              {facility.chambers.map((chamber) => {
                const chamberPct = Math.round(
                  (chamber.occupiedQuintal / chamber.capacityQuintal) * 100,
                );
                return (
                  <div key={chamber.id} className="rounded-2xl border border-line/70 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold">{chamber.name}</p>
                      <Badge tone="neutral">{chamber.tempC}°C</Badge>
                    </div>
                    <div className="mt-2">
                      <Progress value={chamberPct} tone={chamberPct > 85 ? "accent" : "brand"} />
                    </div>
                    <p className="tnum mt-1.5 text-[11.5px] text-muted">
                      {formatQty(chamber.occupiedQuintal)} / {formatQty(chamber.capacityQuintal)}{" "}
                      occupied
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <h2 className="mb-3 text-[13px] font-bold">Facility details</h2>
            <InfoGrid
              columns={1}
              items={[
                { label: "Address", value: facility.address },
                { label: "District", value: facility.district },
                { label: "Temperature range", value: facility.tempRange },
                {
                  label: "Base rate",
                  value: `${formatINR(facility.ratePerQuintalMonth)} / qtl / month`,
                },
                {
                  label: "Crops accepted",
                  value: facility.crops.map((crop) => crops[crop].label).join(", "),
                },
              ]}
            />
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 text-[13px] font-bold">Charges</h2>
            <ul className="flex flex-col gap-2.5">
              {pricingRows.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="text-muted">
                    {row.label}
                    <span className="block text-[10.5px] text-muted/80">{row.unit}</span>
                  </span>
                  <span className="tnum font-semibold">
                    {formatINR(row.id === "P1" ? facility.ratePerQuintalMonth : row.rate)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              Final rent is calculated from quantity and duration when you book. Payments are
              simulated.
            </p>
          </Card>
        </div>
      </div>
    </Page>
  );
}

/* -------------------------------- Book storage -------------------------------- */

export function BookStorageScreen({ basePath }: { basePath: string }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { facilities, lots, fpoLots, role, bookStorage, toast } = useStore();
  const facility = facilities.find((item) => item.id === id);

  const lotOptions = useMemo(() => {
    if (role === "fpo") {
      return fpoLots
        .filter((lot) => lot.status !== "sold")
        .map((lot) => ({
          value: lot.id,
          label: `${lot.id} · ${crops[lot.crop].label} ${lot.variety} · ${formatQty(lot.qtyQuintal)}`,
        }));
    }
    return lots
      .filter((lot) => lot.mine && lot.status !== "sold")
      .map((lot) => ({
        value: lot.id,
        label: `${lot.id} · ${crops[lot.crop].label} ${lot.variety} · ${formatQty(lot.qtyQuintal)}`,
      }));
  }, [lots, fpoLots, role]);

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "lotId",
        label: "Produce lot",
        type: "select",
        required: true,
        span: 2,
        options: lotOptions,
      },
      {
        name: "qtyQuintal",
        label: "Quantity to store (qtl)",
        type: "number",
        required: true,
        min: 1,
        placeholder: "e.g. 120",
      },
      { name: "fromDate", label: "Storage from", type: "date", required: true },
      { name: "toDate", label: "Storage until", type: "date", required: true },
    ],
    [lotOptions],
  );

  const form = useForm(
    { lotId: lotOptions[0]?.value ?? "", qtyQuintal: "", fromDate: TODAY, toDate: "2026-05-26" },
    fields,
  );
  const [formError, setFormError] = useState("");

  if (!facility) {
    return (
      <Page
        title="Facility not found"
        extraCrumbs={[{ label: "Storage", to: `${basePath}/storage` }]}
      >
        <EmptyState
          icon={<Warehouse className="h-5 w-5" />}
          title="That storage facility is unavailable"
          body="Pick another verified facility from storage discovery."
          action={
            <Button size="sm" onClick={() => navigate(`${basePath}/storage`)}>
              Find storage
            </Button>
          }
        />
      </Page>
    );
  }

  const selectedLot =
    role === "fpo"
      ? fpoLots.find((lot) => lot.id === form.values.lotId)
      : lots.find((lot) => lot.id === form.values.lotId);
  const qty = Number(form.values.qtyQuintal);
  const days = Math.max(
    0,
    Math.round(
      (new Date(form.values.toDate).getTime() - new Date(form.values.fromDate).getTime()) /
        86400000,
    ),
  );
  const months = Math.max(1, Math.round(days / 30));
  const estimate =
    Number.isFinite(qty) && qty > 0 ? Math.round(qty * facility.ratePerQuintalMonth * months) : 0;

  const submit = () => {
    setFormError("");
    if (!form.validate()) return;
    if (!selectedLot) {
      form.setErrors((current) => ({ ...current, lotId: "Select a lot to store" }));
      return;
    }
    if (Number(form.values.qtyQuintal) > selectedLot.qtyQuintal) {
      form.setErrors((current) => ({
        ...current,
        qtyQuintal: `Lot only has ${selectedLot.qtyQuintal} qtl available`,
      }));
      return;
    }
    if (form.values.toDate <= form.values.fromDate) {
      form.setErrors((current) => ({
        ...current,
        toDate: "Return date must be after the start date",
      }));
      return;
    }
    if (Number(form.values.qtyQuintal) > facility.availableQuintal) {
      setFormError(
        `Only ${formatQty(facility.availableQuintal)} is available at this facility right now.`,
      );
      return;
    }

    const booking = bookStorage({
      facilityId: facility.id,
      crop: selectedLot.crop,
      qtyQuintal: Number(form.values.qtyQuintal),
      fromDate: form.values.fromDate,
      toDate: form.values.toDate,
      lotId: selectedLot.id,
    });
    if (!booking) {
      setFormError("Could not create the booking. Try again.");
      return;
    }
    toast(`Booking ${booking.id} requested · awaiting approval`);
    navigate(`${basePath}/bookings/${booking.id}`, { replace: true });
  };

  return (
    <Page
      title={`Book storage · ${facility.name}`}
      subtitle={`${facility.address}, ${facility.district} · ${formatINR(facility.ratePerQuintalMonth)}/qtl/month`}
      extraCrumbs={[
        { label: "Storage", to: `${basePath}/storage` },
        { label: facility.name, to: `${basePath}/storage/${facility.id}` },
        { label: "Book" },
      ]}
    >
      <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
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
            {formError ? (
              <p
                role="alert"
                className="rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12.5px] font-medium text-danger"
              >
                {formError}
              </p>
            ) : null}
            <Button type="submit" size="lg" full>
              Request booking
            </Button>
          </form>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <h2 className="text-[13px] font-bold">Booking summary</h2>
            <InfoGrid
              columns={1}
              items={[
                {
                  label: "Lot",
                  value: selectedLot
                    ? `${selectedLot.id} · ${crops[selectedLot.crop].label}`
                    : "Select a lot",
                },
                {
                  label: "Quantity",
                  value: Number.isFinite(qty) && qty > 0 ? formatQty(qty) : "—",
                },
                {
                  label: "Duration",
                  value: days > 0 ? `${days} days · ${months} month${months > 1 ? "s" : ""}` : "—",
                },
                {
                  label: "Rate",
                  value: `${formatINR(facility.ratePerQuintalMonth)} / qtl / month`,
                },
                { label: "Estimated rent", value: estimate > 0 ? formatINR(estimate) : "—" },
                { label: "Available capacity", value: formatQty(facility.availableQuintal) },
              ]}
            />
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              The facility owner approves your request. You&apos;ll see it in My Bookings with a
              pending status until then. Rent is simulated.
            </p>
          </Card>
          <Card className="p-5">
            <h2 className="text-[13px] font-bold">Chamber conditions</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {facility.chambers.map((chamber) => (
                <li
                  key={chamber.id}
                  className="flex items-center justify-between gap-2 text-[12.5px]"
                >
                  <span className="text-muted">{chamber.name}</span>
                  <span className="tnum font-semibold">
                    {chamber.tempC}°C · {chamber.capacityQuintal - chamber.occupiedQuintal} qtl free
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </Page>
  );
}

/* ------------------------------ Bookings list/detail ------------------------------ */

export function BookingsListScreen({ basePath }: { basePath: string }) {
  const navigate = useNavigate();
  const { bookings } = useStore();
  const mine = bookings.filter((booking) => booking.mine);

  const columns: DataColumn<Booking>[] = [
    {
      key: "facilityName",
      header: "Facility",
      primary: true,
      render: (row) => (
        <div>
          <p className="text-[13px] font-semibold">{row.facilityName}</p>
          <p className="tnum text-[11px] text-muted">{row.id}</p>
        </div>
      ),
      sortValue: (row) => row.facilityName,
    },
    {
      key: "crop",
      header: "Produce",
      render: (row) => <span className="capitalize">{crops[row.crop].label}</span>,
      sortValue: (row) => crops[row.crop].label,
    },
    {
      key: "qtyQuintal",
      header: "Quantity",
      render: (row) => <span className="tnum">{formatQty(row.qtyQuintal)}</span>,
      sortValue: (row) => row.qtyQuintal,
    },
    {
      key: "fromDate",
      header: "Period",
      render: (row) => (
        <span className="tnum text-[12px]">
          {formatDate(row.fromDate)} → {formatDate(row.toDate)}
        </span>
      ),
      sortValue: (row) => row.fromDate,
    },
    {
      key: "amount",
      header: "Amount",
      render: (row) => <span className="tnum font-semibold">{formatINR(row.amount)}</span>,
      sortValue: (row) => row.amount,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={bookingStatusTone[row.status]}>
          {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
        </Badge>
      ),
      sortValue: (row) => row.status,
    },
  ];

  return (
    <Page
      title="My storage bookings"
      subtitle="Track requested, active and completed storage bookings for your produce."
      action={
        <Button size="sm" onClick={() => navigate(`${basePath}/storage`)}>
          <Warehouse className="h-4 w-4" /> Find storage
        </Button>
      }
    >
      <DataTable
        rows={mine}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => navigate(`${basePath}/bookings/${row.id}`)}
        searchText={(row) => `${row.id} ${row.facilityName} ${crops[row.crop].label}`}
        searchPlaceholder="Search facility or booking ID"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "pending", label: "Pending" },
              { value: "active", label: "Active" },
              { value: "completed", label: "Completed" },
              { value: "declined", label: "Declined" },
            ],
            getValue: (row) => row.status,
          },
        ]}
        exportName="storage-bookings"
        empty={{
          title: "No storage bookings yet",
          body: "Find a verified facility and request space for your produce.",
          action: (
            <Button size="sm" onClick={() => navigate(`${basePath}/storage`)}>
              Find storage
            </Button>
          ),
        }}
      />
    </Page>
  );
}

export function BookingDetailsScreen({ basePath }: { basePath: string }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { bookings, facilities, role, setBookingStatus, toast } = useStore();
  const booking = bookings.find((item) => item.id === id);

  if (!booking) {
    return (
      <Page
        title="Booking not found"
        extraCrumbs={[{ label: "Bookings", to: `${basePath}/bookings` }]}
      >
        <EmptyState
          icon={<CalendarDays className="h-5 w-5" />}
          title="We couldn't find that booking"
          body="The booking may belong to a different workspace."
          action={
            <Button size="sm" onClick={() => navigate(`${basePath}/bookings`)}>
              Back to bookings
            </Button>
          }
        />
      </Page>
    );
  }

  const facility = facilities.find((item) => item.id === booking.facilityId);
  const isStorage = role === "storage";
  const steps = [
    {
      label: "Booking requested",
      note: `By ${booking.requestedBy}`,
      time: formatDate(booking.createdAt),
      done: true,
    },
    {
      label: booking.status === "declined" ? "Request declined" : "Approved by facility",
      note:
        booking.status === "pending"
          ? "Waiting for facility owner"
          : booking.status === "declined"
            ? "No space allocated"
            : "Space allocated",
      done: booking.status === "active" || booking.status === "completed",
    },
    {
      label: "Produce in storage",
      note:
        booking.status === "active"
          ? `${formatQty(booking.qtyQuintal)} stored`
          : booking.status === "completed"
            ? "Cleared"
            : "Not started",
      done: booking.status === "active" || booking.status === "completed",
    },
    {
      label: "Booking completed",
      note:
        booking.status === "completed"
          ? "Produce checked out"
          : `Scheduled ${formatDate(booking.toDate)}`,
      done: booking.status === "completed",
    },
  ];

  return (
    <Page
      title={`Booking ${booking.id}`}
      subtitle={`${booking.facilityName} · ${formatQty(booking.qtyQuintal)} ${crops[booking.crop].label.toLowerCase()}`}
      extraCrumbs={[{ label: "Bookings", to: `${basePath}/bookings` }, { label: booking.id }]}
      action={
        <Badge tone={bookingStatusTone[booking.status]}>
          {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
        </Badge>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <DetailSection title="Booking details">
          <InfoGrid
            items={[
              { label: "Facility", value: booking.facilityName },
              { label: "Booking ID", value: booking.id },
              {
                label: "Produce",
                value: `${crops[booking.crop].label}${booking.lotId ? ` · ${booking.lotId}` : ""}`,
              },
              { label: "Quantity", value: formatQty(booking.qtyQuintal) },
              { label: "Storage from", value: formatDate(booking.fromDate) },
              { label: "Storage until", value: formatDate(booking.toDate) },
              { label: "Estimated rent", value: formatINR(booking.amount) },
              { label: "Requested by", value: booking.requestedBy },
              { label: "Requested on", value: formatDate(booking.createdAt) },
              {
                label: "Status",
                value: <Badge tone={bookingStatusTone[booking.status]}>{booking.status}</Badge>,
              },
            ]}
          />

          <div className="mt-5 flex flex-wrap gap-2 border-t border-line/60 pt-4">
            {isStorage && booking.status === "pending" ? (
              <>
                <Button
                  onClick={() => {
                    setBookingStatus(booking.id, "active");
                    toast(`Booking ${booking.id} approved · chamber allocated`);
                  }}
                >
                  Approve booking
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    setBookingStatus(booking.id, "declined");
                    toast(`Booking ${booking.id} declined`, "info");
                  }}
                >
                  Decline
                </Button>
              </>
            ) : null}
            {!isStorage && booking.status === "pending" ? (
              <Button
                variant="danger"
                onClick={() => {
                  setBookingStatus(booking.id, "declined");
                  toast(`Booking ${booking.id} cancelled`, "info");
                }}
              >
                Cancel request
              </Button>
            ) : null}
            {isStorage && booking.status === "active" ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setBookingStatus(booking.id, "completed");
                  toast(`Booking ${booking.id} marked as completed`);
                }}
              >
                Mark completed
              </Button>
            ) : null}
            {booking.status === "pending" || booking.status === "declined" ? (
              <Button variant="outline" onClick={() => navigate(`${basePath}/storage`)}>
                Browse storage
              </Button>
            ) : null}
          </div>
        </DetailSection>

        <div className="flex flex-col gap-4">
          <DetailSection title="Progress">
            <Timeline steps={steps} />
          </DetailSection>
          {facility ? (
            <DetailSection title="Facility">
              <InfoGrid
                columns={1}
                items={[
                  { label: "Name", value: facility.name },
                  { label: "Address", value: `${facility.address}, ${facility.district}` },
                  { label: "Temperature", value: facility.tempRange },
                  { label: "Rate", value: `${formatINR(facility.ratePerQuintalMonth)}/qtl/month` },
                ]}
              />
              <Link
                to={`${basePath}/storage/${facility.id}`}
                className="mt-3 inline-block text-[12.5px] font-semibold text-brand dark:text-mintStrong"
              >
                View facility details
              </Link>
            </DetailSection>
          ) : null}
        </div>
      </div>
    </Page>
  );
}
