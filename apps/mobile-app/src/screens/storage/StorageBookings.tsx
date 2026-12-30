import { useMemo, useState } from "react";
import { CalendarCheck, Check, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Segmented,
  type BadgeTone,
} from "../../components/ui";
import { cropImage, formatINR, formatQty, shortDate } from "../../lib/format";
import { useStore } from "../../store/store";
import type { Booking, BookingStatus } from "../../types";

const statusMeta: Record<BookingStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Awaiting approval", tone: "warning" },
  active: { label: "Active", tone: "success" },
  declined: { label: "Declined", tone: "danger" },
  completed: { label: "Completed", tone: "neutral" },
};

type BookingView = "requests" | "active" | "history";

export function StorageBookings() {
  const { bookings, facilities, setBookingStatus, toast } = useStore();
  const [view, setView] = useState<BookingView>("requests");

  const facilityIds = useMemo(
    () => facilities.filter((facility) => facility.mine).map((facility) => facility.id),
    [facilities],
  );
  const mine = useMemo(
    () => bookings.filter((booking) => facilityIds.includes(booking.facilityId)),
    [bookings, facilityIds],
  );

  const requests = mine.filter((booking) => booking.status === "pending");
  const active = mine.filter((booking) => booking.status === "active");
  const history = mine.filter((booking) => booking.status === "declined" || booking.status === "completed");
  const list = view === "requests" ? requests : view === "active" ? active : history;

  const decide = (booking: Booking, status: BookingStatus) => {
    setBookingStatus(booking.id, status);
    if (status === "active") {
      toast(`${booking.id} approved · chamber slot reserved (demo)`);
    } else if (status === "declined") {
      toast(`${booking.id} declined`, "info");
    } else {
      toast(`${booking.id} checked out & completed`, "info");
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-[22px] font-bold tracking-tight">Bookings</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Approve farmer requests, manage stored produce
        </p>
      </div>

      <Segmented
        value={view}
        onChange={setView}
        options={[
          { value: "requests", label: "Requests", count: requests.length },
          { value: "active", label: "Active", count: active.length },
          { value: "history", label: "History", count: history.length },
        ]}
      />

      {list.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={<CalendarCheck className="h-5 w-5" />}
            title={
              view === "requests"
                ? "No pending requests"
                : view === "active"
                  ? "No active bookings"
                  : "No booking history yet"
            }
            body={
              view === "requests"
                ? "When farmers book storage from their workspace, requests land here for approval."
                : "Approved and completed bookings will be listed here."
            }
            action={
              view !== "requests" ? (
                <Button size="sm" variant="secondary" onClick={() => setView("requests")}>
                  View requests
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {list.map((booking) => {
            const meta = statusMeta[booking.status];
            return (
              <Card key={booking.id} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    {booking.id}
                  </span>
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <img
                    src={cropImage(booking.crop)}
                    alt={booking.crop}
                    className="h-12 w-12 shrink-0 rounded-2xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold capitalize">
                      {booking.crop} · {formatQty(booking.qtyQuintal)}
                    </p>
                    <p className="truncate text-[11.5px] text-muted">
                      {booking.requestedBy} · {booking.facilityName}
                    </p>
                  </div>
                </div>

                <div className="tnum mt-3 grid grid-cols-2 gap-2.5 rounded-2xl bg-surface2 px-3.5 py-3 text-[12px]">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      Window
                    </p>
                    <p className="mt-0.5 font-bold">
                      {shortDate(booking.fromDate)} – {shortDate(booking.toDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      Amount
                    </p>
                    <p className="mt-0.5 font-bold">{formatINR(booking.amount)}</p>
                  </div>
                </div>

                {booking.status === "pending" ? (
                  <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                    <Button size="sm" onClick={() => decide(booking, "active")}>
                      <Check className="h-4 w-4" /> Approve
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => decide(booking, "declined")}>
                      <X className="h-4 w-4" /> Decline
                    </Button>
                  </div>
                ) : null}

                {booking.status === "active" ? (
                  <Button
                    full
                    size="sm"
                    variant="outline"
                    className="mt-3.5"
                    onClick={() => decide(booking, "completed")}
                  >
                    Check out produce
                  </Button>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      <p className="mt-5 text-center text-[11px] leading-relaxed text-muted">
        Approvals, payments and slot allocation are simulated for this frontend demo.
      </p>
    </div>
  );
}
