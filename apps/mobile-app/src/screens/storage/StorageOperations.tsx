import {
  ArrowDownToLine,
  BellRing,
  CalendarDays,
  CheckCircle2,
  Droplets,
  PackageCheck,
  Thermometer,
  Wrench,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { TrendArea, TrendBars } from "../../components/charts";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Progress,
  SelectInput,
  Sheet,
  StatTile,
  TextInput,
} from "../../components/ui";
import { crops, TODAY } from "../../data/mock";
import { addDays, formatDate, formatINR, formatQty, shortDate } from "../../lib/format";
import { useStore } from "../../store/store";
import type { MaintenanceTask, SensorReading } from "../../types";
import { DataTable, type DataColumn } from "../shared/DataTable";
import { DetailSection, InfoGrid } from "../shared/Detail";
import { FormFields, useForm, type FormField } from "../shared/Form";
import { Page } from "../shared/Page";
import { bookingStatusTone } from "../shared/StorageScreens";

/* ---------------------------- Active storage bookings --------------------------- */

export function ActiveStorageBookingsScreen() {
  const navigate = useNavigate();
  const { bookings, facilities } = useStore();
  const facilityIds = facilities.filter((facility) => facility.mine).map((facility) => facility.id);
  const active = bookings.filter(
    (booking) => facilityIds.includes(booking.facilityId) && booking.status === "active",
  );
  const endingSoon = active.filter((booking) => {
    const days = Math.round(
      (new Date(booking.toDate).getTime() - new Date(TODAY).getTime()) / 86400000,
    );
    return days <= 10;
  });

  return (
    <Page
      title="Active storage bookings"
      subtitle="Bookings currently occupying space in your facilities, with tenure and rent details."
      action={
        <Button size="sm" variant="outline" onClick={() => navigate("/storage/bookings")}>
          All bookings
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Active bookings"
          value={String(active.length)}
          hint="Produce in chambers"
          icon={<CalendarDays className="h-4 w-4" />}
        />
        <StatTile
          label="Quantity stored"
          value={formatQty(active.reduce((sum, item) => sum + item.qtyQuintal, 0))}
          hint="Across active bookings"
          tone="info"
        />
        <StatTile
          label="Rent run-rate"
          value={formatINR(active.reduce((sum, item) => sum + item.amount, 0))}
          hint="Booked value"
          tone="success"
        />
        <StatTile
          label="Ending soon"
          value={String(endingSoon.length)}
          hint="Within 10 days"
          tone="accent"
        />
      </div>

      {active.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-5 w-5" />}
          title="No active bookings"
          body="Approve pending booking requests to activate storage. Active bookings will appear here with their tenure."
          action={
            <Button size="sm" onClick={() => navigate("/storage/bookings")}>
              Review booking requests
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {active.map((booking) => {
            const start = new Date(booking.fromDate).getTime();
            const end = new Date(booking.toDate).getTime();
            const now = new Date(TODAY).getTime();
            const pct = Math.min(
              100,
              Math.max(0, Math.round(((now - start) / (end - start)) * 100)),
            );
            const daysLeft = Math.max(0, Math.round((end - now) / 86400000));
            return (
              <Card key={booking.id} className="flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold">
                      {crops[booking.crop].label} · {formatQty(booking.qtyQuintal)}
                    </p>
                    <p className="tnum text-[11.5px] text-muted">
                      {booking.id} · {booking.facilityName}
                    </p>
                  </div>
                  <Badge tone={bookingStatusTone[booking.status]}>Active</Badge>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[11.5px] text-muted">
                    <span className="tnum">
                      {formatDate(booking.fromDate)} → {formatDate(booking.toDate)}
                    </span>
                    <span
                      className={`tnum font-semibold ${daysLeft <= 10 ? "text-danger" : "text-ink"}`}
                    >
                      {daysLeft} days left
                    </span>
                  </div>
                  <Progress value={pct} tone={daysLeft <= 10 ? "accent" : "brand"} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-3">
                  <span className="text-[12px] text-muted">
                    {booking.requestedBy} ·{" "}
                    <span className="tnum font-semibold text-ink">{formatINR(booking.amount)}</span>
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate(`/storage/bookings/${booking.id}`)}
                  >
                    Booking details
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

/* ------------------------------- Inventory details ------------------------------ */

export function InventoryDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { inventory, facilities, sensorReadings, update, toast } = useStore();
  const item = inventory.find((entry) => entry.id === id);

  if (!item) {
    return (
      <Page
        title="Inventory record not found"
        extraCrumbs={[{ label: "Inventory", to: "/storage/inventory" }]}
      >
        <EmptyState
          icon={<PackageCheck className="h-5 w-5" />}
          title="We couldn't find that inventory record"
          body="It may have been removed or belongs to another facility."
          action={
            <Button size="sm" onClick={() => navigate("/storage/inventory")}>
              Back to inventory
            </Button>
          }
        />
      </Page>
    );
  }

  const facility = facilities.find((entry) => entry.id === item.facilityId);
  const readings = sensorReadings
    .filter((reading) => reading.facilityId === item.facilityId && reading.chamber === item.chamber)
    .slice(-4)
    .reverse();

  const days = item.daysLeft;

  return (
    <Page
      title={`${crops[item.crop].label} · ${formatQty(item.qtyQuintal)}`}
      subtitle={`${item.id} · lot ${item.lotId} · ${item.owner}`}
      extraCrumbs={[{ label: "Inventory", to: "/storage/inventory" }, { label: item.id }]}
      action={
        <Badge
          tone={
            item.status === "stored"
              ? "success"
              : item.status === "checked_out"
                ? "neutral"
                : "info"
          }
        >
          {item.status === "stored"
            ? "In storage"
            : item.status === "checked_out"
              ? "Checked out"
              : "Released"}
        </Badge>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col gap-4">
          <DetailSection title="Storage record">
            <InfoGrid
              items={[
                { label: "Record ID", value: item.id },
                { label: "Lot", value: item.lotId },
                { label: "Produce", value: crops[item.crop].label },
                { label: "Quantity", value: formatQty(item.qtyQuintal) },
                { label: "Owner", value: item.owner },
                { label: "Facility", value: item.facilityName },
                { label: "Chamber", value: item.chamber },
                { label: "Stored since", value: formatDate(item.sinceDate) },
                { label: "Chamber temperature", value: `${item.tempC}°C` },
                { label: "Chamber humidity", value: `${item.humidity}%` },
                {
                  label: "Storage booked until",
                  value: item.daysLeft > 0 ? `${days} days remaining` : "Tenure ended",
                },
                { label: "Status", value: item.status === "stored" ? "In storage" : "Checked out" },
              ]}
            />
            {item.status === "stored" ? (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line/60 pt-4">
                <Button
                  onClick={() => {
                    update("inventory", item.id, { status: "checked_out", daysLeft: 0 });
                    toast(`${item.id} checked out · ${formatQty(item.qtyQuintal)} released`);
                  }}
                >
                  <ArrowDownToLine className="h-4 w-4" /> Check out full quantity
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    update("inventory", item.id, { daysLeft: item.daysLeft + 30 });
                    toast(`Storage extended by 30 days · now ${item.daysLeft + 30} days left`);
                  }}
                >
                  Extend by 30 days
                </Button>
                <Button variant="outline" onClick={() => navigate("/storage/check-in")}>
                  Check in new lot
                </Button>
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line/60 pt-4">
                <Button variant="outline" onClick={() => navigate("/storage/inventory")}>
                  Back to inventory
                </Button>
              </div>
            )}
          </DetailSection>
        </div>

        <div className="flex flex-col gap-4">
          <DetailSection title="Chamber conditions">
            <InfoGrid
              items={[
                { label: "Current temperature", value: `${item.tempC}°C` },
                { label: "Current humidity", value: `${item.humidity}%` },
                { label: "Facility range", value: facility?.tempRange ?? "—" },
              ]}
            />
            {readings.length > 0 ? (
              <div className="mt-3 flex flex-col gap-2">
                {readings.map((reading) => (
                  <div
                    key={reading.id}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-surface2/70 px-3.5 py-2.5"
                  >
                    <span className="text-[12px] text-muted">
                      {formatDate(reading.recordedAt.slice(0, 10))} · {reading.recordedAt.slice(11)}
                    </span>
                    <span className="tnum text-[12.5px] font-semibold">
                      <Thermometer className="mr-1 inline h-3.5 w-3.5" />
                      {reading.tempC}°C
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
                No sensor readings recorded for this chamber yet.
              </p>
            )}
            <Button
              size="sm"
              variant="outline"
              className="mt-3"
              onClick={() => navigate("/storage/temperature")}
            >
              Temperature records
            </Button>
          </DetailSection>
          {facility ? (
            <DetailSection title="Facility">
              <InfoGrid
                columns={1}
                items={[
                  { label: "Name", value: facility.name },
                  { label: "Address", value: `${facility.address}, ${facility.district}` },
                  {
                    label: "Rate",
                    value: `${formatINR(facility.ratePerQuintalMonth)} / qtl / month`,
                  },
                ]}
              />
              <Button
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={() => navigate(`/storage/facilities/${facility.id}`)}
              >
                View facility
              </Button>
            </DetailSection>
          ) : null}
        </div>
      </div>
    </Page>
  );
}

/* --------------------------------- Check-in produce ------------------------------ */

export function CheckInProduceScreen() {
  const navigate = useNavigate();
  const { bookings, facilities, inventory, create, update, patch, makeId, toast } = useStore();
  const myFacilityIds = facilities
    .filter((facility) => facility.mine)
    .map((facility) => facility.id);
  const eligibleBookings = bookings.filter(
    (booking) =>
      myFacilityIds.includes(booking.facilityId) &&
      (booking.status === "active" || booking.status === "pending"),
  );

  const [bookingId, setBookingId] = useState("");
  const [chamber, setChamber] = useState("");
  const [qty, setQty] = useState("");
  const [moisture, setMoisture] = useState("11.5");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const booking = eligibleBookings.find((item) => item.id === bookingId) ?? null;
  const facility = booking ? facilities.find((item) => item.id === booking.facilityId) : null;
  const recent = inventory.filter((item) => item.status === "stored").slice(0, 4);

  const selectBooking = (value: string) => {
    setBookingId(value);
    const next = eligibleBookings.find((item) => item.id === value);
    const nextFacility = next ? facilities.find((item) => item.id === next.facilityId) : null;
    setChamber(nextFacility?.chambers[0]?.name ?? "");
    setQty(next ? String(next.qtyQuintal) : "");
    setErrors({});
  };

  const submit = () => {
    const next: Record<string, string> = {};
    const qtyValue = Number(qty);
    const moistureValue = Number(moisture);
    if (!booking) next.booking = "Select a booking to check in against";
    if (!chamber) next.chamber = "Select a chamber";
    if (!Number.isFinite(qtyValue) || qtyValue <= 0) next.qty = "Enter quantity above 0 qtl";
    else if (booking && qtyValue > booking.qtyQuintal)
      next.qty = `Booking is for ${formatQty(booking.qtyQuintal)} only`;
    if (!Number.isFinite(moistureValue) || moistureValue <= 0 || moistureValue > 40)
      next.moisture = "Enter moisture between 1 and 40%";
    setErrors(next);
    if (Object.keys(next).length > 0 || !booking || !facility) return;

    const chamberObj = facility.chambers.find((item) => item.name === chamber);
    const item = {
      id: makeId(
        "INV",
        inventory.map((entry) => entry.id),
      ),
      lotId: booking.lotId ?? `LOT-${booking.id.slice(-4)}`,
      facilityId: facility.id,
      facilityName: facility.name,
      chamber,
      crop: booking.crop,
      qtyQuintal: qtyValue,
      owner: booking.requestedBy,
      sinceDate: TODAY,
      daysLeft: 60,
      tempC: chamberObj?.tempC ?? 3,
      humidity: 85,
      status: "stored" as const,
    };
    create("inventory", item);
    if (booking.status === "pending") patch("bookings", booking.id, { status: "active" });
    const facilityAvailable = Math.max(0, facility.availableQuintal - qtyValue);
    update("facilities", facility.id, { availableQuintal: facilityAvailable });
    toast(`${formatQty(qtyValue)} ${crops[booking.crop].label} checked into ${chamber}`);
    navigate(`/storage/inventory/${item.id}`);
  };

  return (
    <Page
      title="Check-in produce"
      subtitle="Receive produce against a booking, choose a chamber and record moisture at intake."
      extraCrumbs={[{ label: "Inventory", to: "/storage/inventory" }, { label: "Check-in" }]}
    >
      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="p-5">
          {eligibleBookings.length === 0 ? (
            <EmptyState
              icon={<PackageCheck className="h-5 w-5" />}
              title="No bookings available for check-in"
              body="Approve a pending booking request first — then produce can be checked into a chamber against it."
              action={
                <Button size="sm" onClick={() => navigate("/storage/bookings")}>
                  Review bookings
                </Button>
              }
            />
          ) : (
            <div className="flex flex-col gap-3.5">
              <Field label="Booking" error={errors.booking}>
                <SelectInput
                  value={bookingId}
                  onChange={(event) => selectBooking(event.target.value)}
                >
                  <option value="">Select booking</option>
                  {eligibleBookings.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.id} · {crops[item.crop].label} {formatQty(item.qtyQuintal)} ·{" "}
                      {item.requestedBy} · {item.status}
                    </option>
                  ))}
                </SelectInput>
              </Field>

              {booking ? (
                <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-surface2/70 p-3.5 text-[12px] sm:grid-cols-4">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      Produce
                    </p>
                    <p className="mt-0.5 font-semibold">{crops[booking.crop].label}</p>
                  </div>
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      Lot
                    </p>
                    <p className="mt-0.5 font-semibold">{booking.lotId ?? "Not linked"}</p>
                  </div>
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      Owner
                    </p>
                    <p className="mt-0.5 truncate font-semibold">{booking.requestedBy}</p>
                  </div>
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      Booked
                    </p>
                    <p className="tnum mt-0.5 font-semibold">{formatQty(booking.qtyQuintal)}</p>
                  </div>
                </div>
              ) : null}

              <Field label="Chamber" error={errors.chamber}>
                <SelectInput
                  value={chamber}
                  onChange={(event) => setChamber(event.target.value)}
                  disabled={!facility}
                >
                  <option value="">Select chamber</option>
                  {facility?.chambers.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name} · {item.capacityQuintal - item.occupiedQuintal} qtl free ·{" "}
                      {item.tempC}°C
                    </option>
                  ))}
                </SelectInput>
              </Field>

              <div className="grid grid-cols-2 gap-3.5">
                <Field label="Quantity received (qtl)" error={errors.qty}>
                  <TextInput
                    inputMode="decimal"
                    value={qty}
                    onChange={(event) => setQty(event.target.value)}
                    placeholder="e.g. 300"
                  />
                </Field>
                <Field label="Intake moisture (%)" error={errors.moisture}>
                  <TextInput
                    inputMode="decimal"
                    value={moisture}
                    onChange={(event) => setMoisture(event.target.value)}
                  />
                </Field>
              </div>

              <Button size="lg" onClick={submit}>
                <PackageCheck className="h-4 w-4" /> Check in produce
              </Button>
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <p className="text-[13px] font-bold">Check-in checklist</p>
            <ul className="mt-2 flex flex-col gap-1.5 text-[12px] leading-relaxed text-muted">
              <li>· Verify the lot and quantity against the booking.</li>
              <li>· Weigh the produce and record moisture at intake.</li>
              <li>· Choose a clean, calibrated chamber with enough free space.</li>
              <li>· Check in — the produce appears in Stored Inventory immediately.</li>
            </ul>
          </Card>
          <DetailSection
            title="Recently checked in"
            action={
              <Link
                to="/storage/inventory"
                className="text-[12px] font-semibold text-brand dark:text-mintStrong"
              >
                Inventory
              </Link>
            }
          >
            {recent.length === 0 ? (
              <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
                No produce in storage yet.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {recent.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(`/storage/inventory/${item.id}`)}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-line/70 px-3.5 py-2.5 text-left transition hover:bg-surface2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-semibold">
                        {crops[item.crop].label} · {formatQty(item.qtyQuintal)}
                      </p>
                      <p className="tnum truncate text-[11px] text-muted">
                        {item.id} · {item.owner}
                      </p>
                    </div>
                    <span className="tnum text-[11px] text-muted">{shortDate(item.sinceDate)}</span>
                  </button>
                ))}
              </div>
            )}
          </DetailSection>
        </div>
      </div>
    </Page>
  );
}

/* ------------------------------ Temperature records ------------------------------ */

export function TemperatureRecordsScreen() {
  const navigate = useNavigate();
  const { sensorReadings } = useStore();
  const [chamber, setChamber] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = sensorReadings.find((item) => item.id === selectedId) ?? null;

  const chambers = useMemo(
    () => Array.from(new Set(sensorReadings.map((item) => item.chamber))),
    [sensorReadings],
  );
  const filtered = sensorReadings.filter((item) => chamber === "all" || item.chamber === chamber);

  const trend = useMemo(() => {
    const byDate = new Map<string, { sum: number; count: number }>();
    filtered.forEach((item) => {
      const day = item.recordedAt.slice(0, 10);
      const entry = byDate.get(day) ?? { sum: 0, count: 0 };
      entry.sum += item.tempC;
      entry.count += 1;
      byDate.set(day, entry);
    });
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-8)
      .map(([date, entry]) => ({
        month: `${Number(date.slice(8, 10))} Mar`,
        value: Number((entry.sum / entry.count).toFixed(1)),
      }));
  }, [filtered]);

  const temps = filtered.map((item) => item.tempC);
  const avg = temps.length > 0 ? temps.reduce((sum, value) => sum + value, 0) / temps.length : 0;
  const min = temps.length > 0 ? Math.min(...temps) : 0;
  const max = temps.length > 0 ? Math.max(...temps) : 0;
  const alerts = filtered.filter((item) => item.status === "alert").length;

  const columns: DataColumn<SensorReading>[] = [
    {
      key: "chamber",
      header: "Reading",
      primary: true,
      render: (row) => (
        <div>
          <p className="text-[13px] font-semibold">{row.chamber}</p>
          <p className="tnum text-[11px] text-muted">{row.id}</p>
        </div>
      ),
      sortValue: (row) => row.chamber,
    },
    {
      key: "recordedAt",
      header: "Recorded at",
      render: (row) => (
        <span className="tnum text-[12.5px]">
          {formatDate(row.recordedAt.slice(0, 10))} · {row.recordedAt.slice(11, 16)}
        </span>
      ),
      sortValue: (row) => row.recordedAt,
    },
    {
      key: "tempC",
      header: "Temperature",
      render: (row) => (
        <span
          className={`tnum font-semibold ${row.status === "alert" ? "text-danger" : "text-ink"}`}
        >
          {row.tempC}°C
        </span>
      ),
      sortValue: (row) => row.tempC,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={row.status === "alert" ? "danger" : "success"}>
          {row.status === "alert" ? "Out of range" : "Normal"}
        </Badge>
      ),
      sortValue: (row) => row.status,
    },
  ];

  return (
    <Page
      title="Temperature records"
      subtitle="Chamber temperature history from sensors, with out-of-range alerts for cold chambers."
      action={
        <Button size="sm" variant="outline" onClick={() => navigate("/storage/alerts")}>
          <BellRing className="h-4 w-4" /> Sensor alerts
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Average temperature"
          value={`${avg.toFixed(1)}°C`}
          hint={`${filtered.length} readings`}
          icon={<Thermometer className="h-4 w-4" />}
        />
        <StatTile label="Lowest" value={`${min.toFixed(1)}°C`} hint="Coldest reading" tone="info" />
        <StatTile
          label="Highest"
          value={`${max.toFixed(1)}°C`}
          hint="Warmest reading"
          tone="accent"
        />
        <StatTile
          label="Out of range"
          value={String(alerts)}
          hint="Alerts triggered"
          tone="success"
          icon={<BellRing className="h-4 w-4" />}
        />
      </div>

      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <button
          type="button"
          onClick={() => setChamber("all")}
          className={`shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-semibold transition ${
            chamber === "all"
              ? "border-brand bg-brand text-brandInk"
              : "border-line bg-surface text-muted"
          }`}
        >
          All chambers
        </button>
        {chambers.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setChamber(item)}
            className={`shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-semibold transition ${
              chamber === item
                ? "border-brand bg-brand text-brandInk"
                : "border-line bg-surface text-muted"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <Card>
        <p className="text-[13px] font-bold">Average temperature trend</p>
        <p className="text-[11.5px] text-muted">
          Daily average across selected chambers · mock sensor data
        </p>
        {trend.length > 0 ? (
          <TrendArea data={trend} gradientId="storage-temp" formatter={(value) => `${value}°C`} />
        ) : (
          <p className="mt-4 text-[12.5px] text-muted">No readings for this chamber.</p>
        )}
      </Card>

      <DataTable
        rows={filtered}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => setSelectedId(row.id)}
        searchText={(row) => `${row.id} ${row.chamber} ${row.status}`}
        searchPlaceholder="Search chamber or status"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "ok", label: "Normal" },
              { value: "alert", label: "Out of range" },
            ],
            getValue: (row) => row.status,
          },
        ]}
        pageSize={8}
        exportName="storage-temperature-records"
        empty={{
          title: "No temperature readings",
          body: "Sensor readings appear here once chambers are monitored.",
        }}
      />

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Reading ${selected.id}` : "Reading"}
      >
        {selected ? (
          <InfoGrid
            items={[
              { label: "Chamber", value: selected.chamber },
              { label: "Temperature", value: `${selected.tempC}°C` },
              { label: "Humidity", value: `${selected.humidity}%` },
              {
                label: "Recorded at",
                value: `${formatDate(selected.recordedAt.slice(0, 10))} · ${selected.recordedAt.slice(11, 16)}`,
              },
              { label: "Status", value: selected.status === "alert" ? "Out of range" : "Normal" },
              { label: "Facility", value: selected.facilityId },
            ]}
          />
        ) : null}
      </Sheet>
    </Page>
  );
}

/* -------------------------------- Humidity records ------------------------------- */

export function HumidityRecordsScreen() {
  const { sensorReadings } = useStore();
  const [chamber, setChamber] = useState("all");
  const chambers = useMemo(
    () => Array.from(new Set(sensorReadings.map((item) => item.chamber))),
    [sensorReadings],
  );
  const filtered = sensorReadings.filter((item) => chamber === "all" || item.chamber === chamber);

  const trend = useMemo(() => {
    const byDate = new Map<string, { sum: number; count: number }>();
    filtered.forEach((item) => {
      const day = item.recordedAt.slice(0, 10);
      const entry = byDate.get(day) ?? { sum: 0, count: 0 };
      entry.sum += item.humidity;
      entry.count += 1;
      byDate.set(day, entry);
    });
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-8)
      .map(([date, entry]) => ({
        month: `${Number(date.slice(8, 10))} Mar`,
        value: Math.round(entry.sum / entry.count),
      }));
  }, [filtered]);

  const values = filtered.map((item) => item.humidity);
  const avg = values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
  const min = values.length > 0 ? Math.min(...values) : 0;
  const max = values.length > 0 ? Math.max(...values) : 0;
  const dry = filtered.filter((item) => item.humidity < 70).length;

  const columns: DataColumn<SensorReading>[] = [
    {
      key: "chamber",
      header: "Reading",
      primary: true,
      render: (row) => (
        <div>
          <p className="text-[13px] font-semibold">{row.chamber}</p>
          <p className="tnum text-[11px] text-muted">{row.id}</p>
        </div>
      ),
      sortValue: (row) => row.chamber,
    },
    {
      key: "recordedAt",
      header: "Recorded at",
      render: (row) => (
        <span className="tnum text-[12.5px]">
          {formatDate(row.recordedAt.slice(0, 10))} · {row.recordedAt.slice(11, 16)}
        </span>
      ),
      sortValue: (row) => row.recordedAt,
    },
    {
      key: "humidity",
      header: "Humidity",
      render: (row) => (
        <span className={`tnum font-semibold ${row.humidity < 70 ? "text-danger" : "text-ink"}`}>
          {row.humidity}%
        </span>
      ),
      sortValue: (row) => row.humidity,
    },
    {
      key: "tempC",
      header: "Temperature",
      render: (row) => <span className="tnum text-[12.5px]">{row.tempC}°C</span>,
      sortValue: (row) => row.tempC,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={row.humidity < 70 ? "warning" : "success"}>
          {row.humidity < 70 ? "Dry air" : "Optimal"}
        </Badge>
      ),
      sortValue: (row) => (row.humidity < 70 ? "dry" : "optimal"),
    },
  ];

  return (
    <Page
      title="Humidity records"
      subtitle="Relative humidity history per chamber so stored produce stays in its ideal moisture band."
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Average humidity"
          value={`${avg.toFixed(0)}%`}
          hint={`${filtered.length} readings`}
          icon={<Droplets className="h-4 w-4" />}
        />
        <StatTile label="Lowest" value={`${min}%`} hint="Driest reading" tone="accent" />
        <StatTile label="Highest" value={`${max}%`} hint="Most humid reading" tone="info" />
        <StatTile
          label="Dry air readings"
          value={String(dry)}
          hint="Below 70% humidity"
          tone="success"
        />
      </div>

      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <button
          type="button"
          onClick={() => setChamber("all")}
          className={`shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-semibold transition ${
            chamber === "all"
              ? "border-brand bg-brand text-brandInk"
              : "border-line bg-surface text-muted"
          }`}
        >
          All chambers
        </button>
        {chambers.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setChamber(item)}
            className={`shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-semibold transition ${
              chamber === item
                ? "border-brand bg-brand text-brandInk"
                : "border-line bg-surface text-muted"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <Card>
        <p className="text-[13px] font-bold">Average humidity trend</p>
        <p className="text-[11.5px] text-muted">
          Daily average relative humidity · mock sensor data
        </p>
        {trend.length > 0 ? (
          <TrendBars data={trend} formatter={(value) => `${value}%`} />
        ) : (
          <p className="mt-4 text-[12.5px] text-muted">No readings for this chamber.</p>
        )}
        <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-medium text-muted">
          <span>· Cold chambers target 85–92% RH</span>
          <span>· Ambient halls target 60–70% RH</span>
        </div>
      </Card>

      <DataTable
        rows={filtered}
        columns={columns}
        rowKey={(row) => row.id}
        searchText={(row) => `${row.id} ${row.chamber} ${row.humidity}`}
        searchPlaceholder="Search chamber or humidity"
        pageSize={8}
        exportName="storage-humidity-records"
        empty={{
          title: "No humidity readings",
          body: "Humidity readings appear here once chambers are monitored.",
        }}
      />
    </Page>
  );
}

/* --------------------------------- Maintenance ---------------------------------- */

const priorityTone: Record<MaintenanceTask["priority"], "neutral" | "accent" | "danger"> = {
  low: "neutral",
  medium: "accent",
  high: "danger",
};
const taskStatusTone: Record<MaintenanceTask["status"], "warning" | "info" | "success"> = {
  open: "warning",
  in_progress: "info",
  done: "success",
};
const taskStatusLabel: Record<MaintenanceTask["status"], string> = {
  open: "Open",
  in_progress: "In progress",
  done: "Completed",
};

export function MaintenanceScreen() {
  const navigate = useNavigate();
  const { maintenanceTasks, facilities } = useStore();
  const facilityName = (facilityId: string) =>
    facilities.find((item) => item.id === facilityId)?.name ?? facilityId;

  const columns: DataColumn<MaintenanceTask>[] = [
    {
      key: "title",
      header: "Task",
      primary: true,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mint text-brand dark:text-mintStrong">
            <Wrench className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{row.title}</p>
            <p className="text-[11px] text-muted">
              {row.id} · {facilityName(row.facilityId)} · {row.chamber}
            </p>
          </div>
        </div>
      ),
      sortValue: (row) => row.title,
    },
    {
      key: "category",
      header: "Category",
      render: (row) => <Badge tone="neutral">{row.category}</Badge>,
      sortValue: (row) => row.category,
    },
    {
      key: "priority",
      header: "Priority",
      render: (row) => (
        <Badge tone={priorityTone[row.priority]}>
          {row.priority.charAt(0).toUpperCase() + row.priority.slice(1)}
        </Badge>
      ),
      sortValue: (row) => row.priority,
    },
    {
      key: "dueDate",
      header: "Due",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.dueDate)}</span>,
      sortValue: (row) => row.dueDate,
    },
    {
      key: "assignee",
      header: "Assigned to",
      render: (row) => <span className="text-[12.5px]">{row.assignee}</span>,
      sortValue: (row) => row.assignee,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={taskStatusTone[row.status]}>{taskStatusLabel[row.status]}</Badge>
      ),
      sortValue: (row) => row.status,
    },
  ];

  return (
    <Page
      title="Storage maintenance"
      subtitle="Plan repairs, inspections, cleaning and calibration for chambers and equipment."
      action={
        <Button size="sm" onClick={() => navigate("/storage/maintenance/new")}>
          <Wrench className="h-4 w-4" /> Schedule task
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Open tasks"
          value={String(maintenanceTasks.filter((task) => task.status === "open").length)}
          hint="To be scheduled"
          tone="accent"
        />
        <StatTile
          label="In progress"
          value={String(maintenanceTasks.filter((task) => task.status === "in_progress").length)}
          hint="With technicians"
          tone="info"
          icon={<Wrench className="h-4 w-4" />}
        />
        <StatTile
          label="High priority"
          value={String(
            maintenanceTasks.filter((task) => task.priority === "high" && task.status !== "done")
              .length,
          )}
          hint="Needs immediate attention"
          tone="success"
        />
        <StatTile
          label="Completed"
          value={String(maintenanceTasks.filter((task) => task.status === "done").length)}
          hint="Signed off"
        />
      </div>

      <DataTable
        rows={maintenanceTasks}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => navigate(`/storage/maintenance/${row.id}`)}
        searchText={(row) =>
          `${row.id} ${row.title} ${row.assignee} ${row.chamber} ${facilityName(row.facilityId)}`
        }
        searchPlaceholder="Search task, chamber or assignee"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "open", label: "Open" },
              { value: "in_progress", label: "In progress" },
              { value: "done", label: "Completed" },
            ],
            getValue: (row) => row.status,
          },
          {
            key: "priority",
            label: "priorities",
            options: [
              { value: "high", label: "High" },
              { value: "medium", label: "Medium" },
              { value: "low", label: "Low" },
            ],
            getValue: (row) => row.priority,
          },
        ]}
        exportName="storage-maintenance"
        empty={{
          title: "No maintenance tasks",
          body: "Schedule inspections, repairs and cleaning so chambers stay in optimal condition.",
          action: (
            <Button size="sm" onClick={() => navigate("/storage/maintenance/new")}>
              Schedule task
            </Button>
          ),
        }}
      />
    </Page>
  );
}

export function MaintenanceNewScreen() {
  const navigate = useNavigate();
  const { facilities, maintenanceTasks, create, makeId, toast } = useStore();

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "title",
        label: "Task title",
        required: true,
        span: 2,
        placeholder: "e.g. Compressor belt replacement",
      },
      {
        name: "facilityId",
        label: "Facility",
        type: "select",
        required: true,
        options: facilities.map((facility) => ({ value: facility.id, label: facility.name })),
      },
      {
        name: "chamber",
        label: "Chamber / area",
        required: true,
        placeholder: "e.g. Chamber 4 · Cold",
      },
      {
        name: "category",
        label: "Category",
        type: "select",
        required: true,
        options: ["Repair", "Inspection", "Cleaning", "Calibration"].map((item) => ({
          value: item,
          label: item,
        })),
      },
      {
        name: "priority",
        label: "Priority",
        type: "select",
        required: true,
        options: [
          { value: "low", label: "Low" },
          { value: "medium", label: "Medium" },
          { value: "high", label: "High" },
        ],
      },
      { name: "dueDate", label: "Due date", type: "date", required: true },
      {
        name: "assignee",
        label: "Assign to",
        required: true,
        placeholder: "e.g. ColdTech Services",
      },
      {
        name: "notes",
        label: "Notes",
        type: "textarea",
        span: 2,
        placeholder: "Issue details, spare parts, access needs…",
      },
    ],
    [facilities],
  );

  const form = useForm(
    {
      title: "",
      facilityId: facilities[0]?.id ?? "",
      chamber: "",
      category: "Inspection",
      priority: "medium",
      dueDate: addDays(TODAY, 7),
      assignee: "",
      notes: "",
    },
    fields,
  );

  const submit = () => {
    if (!form.validate()) return;
    const task: MaintenanceTask = {
      id: makeId(
        "MNT",
        maintenanceTasks.map((item) => item.id),
      ),
      facilityId: form.values.facilityId,
      chamber: form.values.chamber.trim(),
      title: form.values.title.trim(),
      category: form.values.category as MaintenanceTask["category"],
      priority: form.values.priority as MaintenanceTask["priority"],
      status: "open",
      dueDate: form.values.dueDate,
      assignee: form.values.assignee.trim(),
      notes: form.values.notes.trim() || undefined,
    };
    create("maintenanceTasks", task);
    toast(`Maintenance task ${task.id} scheduled`);
    navigate(`/storage/maintenance/${task.id}`);
  };

  return (
    <Page
      title="Schedule maintenance"
      subtitle="Create a maintenance task with facility, chamber, priority and an assignee."
      extraCrumbs={[{ label: "Maintenance", to: "/storage/maintenance" }, { label: "Schedule" }]}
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
              <Wrench className="h-4 w-4" /> Schedule task
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => navigate("/storage/maintenance")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}

export function MaintenanceDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { maintenanceTasks, facilities, update, toast } = useStore();
  const task = maintenanceTasks.find((item) => item.id === id);

  if (!task) {
    return (
      <Page
        title="Task not found"
        extraCrumbs={[{ label: "Maintenance", to: "/storage/maintenance" }]}
      >
        <EmptyState
          icon={<Wrench className="h-5 w-5" />}
          title="We couldn't find that maintenance task"
          body="It may have been removed."
          action={
            <Button size="sm" onClick={() => navigate("/storage/maintenance")}>
              Back to maintenance
            </Button>
          }
        />
      </Page>
    );
  }

  const facility = facilities.find((item) => item.id === task.facilityId);

  return (
    <Page
      title={task.title}
      subtitle={`${task.id} · ${facility?.name ?? task.facilityId} · ${task.chamber}`}
      extraCrumbs={[{ label: "Maintenance", to: "/storage/maintenance" }, { label: task.id }]}
      action={<Badge tone={taskStatusTone[task.status]}>{taskStatusLabel[task.status]}</Badge>}
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <DetailSection title="Task details">
          <InfoGrid
            items={[
              { label: "Category", value: task.category },
              {
                label: "Priority",
                value: <Badge tone={priorityTone[task.priority]}>{task.priority}</Badge>,
              },
              { label: "Due date", value: formatDate(task.dueDate) },
              { label: "Assigned to", value: task.assignee },
              { label: "Facility", value: facility?.name ?? task.facilityId },
              { label: "Chamber / area", value: task.chamber },
            ]}
          />
          {task.notes ? (
            <p className="mt-4 rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
              {task.notes}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2 border-t border-line/60 pt-4">
            {task.status !== "in_progress" && task.status !== "done" ? (
              <Button
                onClick={() => {
                  update("maintenanceTasks", task.id, { status: "in_progress" });
                  toast("Task moved to in progress");
                }}
              >
                Start work
              </Button>
            ) : null}
            {task.status !== "done" ? (
              <Button
                variant="secondary"
                onClick={() => {
                  update("maintenanceTasks", task.id, { status: "done" });
                  toast("Task marked as completed");
                }}
              >
                <CheckCircle2 className="h-4 w-4" /> Mark completed
              </Button>
            ) : null}
            {task.status === "done" ? (
              <Button
                variant="outline"
                onClick={() => {
                  update("maintenanceTasks", task.id, { status: "open" });
                  toast("Task reopened", "info");
                }}
              >
                Reopen task
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => navigate("/storage/maintenance")}>
              All tasks
            </Button>
          </div>
        </DetailSection>

        <div className="flex flex-col gap-4">
          <DetailSection title="Facility & chamber">
            {facility ? (
              <>
                <InfoGrid
                  columns={1}
                  items={[
                    { label: "Facility", value: facility.name },
                    { label: "Temperature range", value: facility.tempRange },
                    { label: "Chambers", value: String(facility.chambers.length) },
                  ]}
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={() => navigate(`/storage/facilities/${facility.id}`)}
                >
                  View facility
                </Button>
              </>
            ) : (
              <p className="text-[12.5px] text-muted">Facility information unavailable.</p>
            )}
          </DetailSection>
          <Card className="p-4">
            <p className="text-[13px] font-bold">Maintenance tip</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Cold chambers should be calibrated quarterly and inspected for door seals and defrost
              cycles before peak storage season.
            </p>
          </Card>
        </div>
      </div>
    </Page>
  );
}

/* ---------------------------------- Sensor alerts -------------------------------- */

export function SensorAlertsScreen() {
  const navigate = useNavigate();
  const { sensorReadings, update, toast } = useStore();
  const [view, setView] = useState<"alerts" | "all">("alerts");

  const alerts = sensorReadings.filter((reading) => reading.status === "alert");
  const rows = view === "alerts" ? alerts : sensorReadings;
  const chambersMonitored = new Set(sensorReadings.map((reading) => reading.chamber)).size;
  const latest = [...sensorReadings].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];

  const resolve = (reading: SensorReading) => {
    update("sensorReadings", reading.id, { status: "ok" });
    toast(`Alert ${reading.id} acknowledged`, "info");
  };

  const columns: DataColumn<SensorReading>[] = [
    {
      key: "chamber",
      header: "Alert",
      primary: true,
      render: (row) => (
        <div>
          <p className="text-[13px] font-semibold">{row.chamber}</p>
          <p className="tnum text-[11px] text-muted">
            {row.id} · {formatDate(row.recordedAt.slice(0, 10))} {row.recordedAt.slice(11, 16)}
          </p>
        </div>
      ),
      sortValue: (row) => row.recordedAt,
    },
    {
      key: "tempC",
      header: "Temperature",
      render: (row) => <span className="tnum font-semibold">{row.tempC}°C</span>,
      sortValue: (row) => row.tempC,
    },
    {
      key: "humidity",
      header: "Humidity",
      render: (row) => <span className="tnum">{row.humidity}%</span>,
      sortValue: (row) => row.humidity,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={row.status === "alert" ? "danger" : "success"}>
          {row.status === "alert" ? "Needs attention" : "Resolved"}
        </Badge>
      ),
      sortValue: (row) => row.status,
    },
    {
      key: "action",
      header: "Action",
      render: (row) =>
        row.status === "alert" ? (
          <Button size="sm" variant="secondary" onClick={() => resolve(row)}>
            Acknowledge
          </Button>
        ) : (
          <span className="text-[12px] text-muted">—</span>
        ),
    },
  ];

  return (
    <Page
      title="Sensor alerts"
      subtitle="Chamber readings that drifted outside their safe band. Acknowledge alerts as your team responds."
      action={
        <Button size="sm" variant="outline" onClick={() => navigate("/storage/maintenance/new")}>
          <Wrench className="h-4 w-4" /> Create maintenance task
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Open alerts"
          value={String(alerts.length)}
          hint="Out-of-range readings"
          tone="accent"
          icon={<BellRing className="h-4 w-4" />}
        />
        <StatTile
          label="Chambers monitored"
          value={String(chambersMonitored)}
          hint="With live sensors"
          tone="info"
        />
        <StatTile
          label="Total readings"
          value={String(sensorReadings.length)}
          hint="Last 14 days"
        />
        <StatTile
          label="Latest reading"
          value={latest ? `${latest.tempC}°C` : "—"}
          hint={latest ? `${latest.chamber} · ${latest.recordedAt.slice(11, 16)}` : "No data"}
          tone="success"
        />
      </div>

      <div className="inline-flex rounded-full bg-surface2 p-1">
        {(["alerts", "all"] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setView(option)}
            aria-pressed={view === option}
            className={`rounded-full px-4 py-2 text-[12px] font-semibold transition ${
              view === option ? "bg-surface text-ink shadow-card" : "text-muted"
            }`}
          >
            {option === "alerts"
              ? `Alerts (${alerts.length})`
              : `All readings (${sensorReadings.length})`}
          </button>
        ))}
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        searchText={(row) => `${row.id} ${row.chamber} ${row.status}`}
        searchPlaceholder="Search chamber or alert ID"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "alert", label: "Needs attention" },
              { value: "ok", label: "Resolved" },
            ],
            getValue: (row) => row.status,
          },
        ]}
        exportName="storage-sensor-alerts"
        empty={{
          title: view === "alerts" ? "No open sensor alerts" : "No sensor readings",
          body:
            view === "alerts"
              ? "Every monitored chamber is inside its safe temperature and humidity band."
              : "Readings appear here as sensors report in.",
          action:
            view === "alerts" ? (
              <Button size="sm" variant="secondary" onClick={() => setView("all")}>
                View all readings
              </Button>
            ) : undefined,
        }}
      />
    </Page>
  );
}
