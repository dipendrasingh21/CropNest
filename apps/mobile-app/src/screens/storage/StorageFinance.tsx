import { ArrowUpRight, CircleDollarSign, Download, ReceiptText, Wallet } from "lucide-react";
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { TrendArea, TrendBars } from "../../components/charts";
import { Badge, Button, Card, StatTile } from "../../components/ui";
import { downloadCsv } from "../../lib/csv";
import { paymentStatusTone } from "../../lib/finance";
import { compactINR, formatDate, formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import { Page } from "../shared/Page";
import { PageSkeleton, useLoading } from "../shared/Skeletons";

const revenueSeries = [
  { month: "Oct", value: 82000 },
  { month: "Nov", value: 96400 },
  { month: "Dec", value: 91000 },
  { month: "Jan", value: 118000 },
  { month: "Feb", value: 110500 },
  { month: "Mar", value: 129600 },
];

export function RevenueDashboardScreen() {
  const navigate = useNavigate();
  const loading = useLoading();
  const { facilities, bookings, payments, invoices } = useStore();

  const storagePayments = useMemo(
    () => payments.filter((payment) => payment.role === "storage"),
    [payments],
  );
  const storageInvoices = useMemo(
    () => invoices.filter((invoice) => invoice.role === "storage"),
    [invoices],
  );

  const collected = storagePayments
    .filter((payment) => payment.direction === "incoming" && payment.status === "paid")
    .reduce((sum, payment) => sum + payment.amount, 0);
  const outstanding = storagePayments
    .filter(
      (payment) =>
        payment.direction === "incoming" &&
        (payment.status === "pending" || payment.status === "processing"),
    )
    .reduce((sum, payment) => sum + payment.amount, 0);
  const expenses = storagePayments
    .filter((payment) => payment.direction === "outgoing" && payment.status === "paid")
    .reduce((sum, payment) => sum + payment.amount, 0);
  const activeBookings = bookings.filter((booking) => booking.status === "active");

  const totalCapacity = facilities.reduce((sum, item) => sum + item.totalQuintal, 0);
  const availableCapacity = facilities.reduce((sum, item) => sum + item.availableQuintal, 0);
  const occupancy =
    totalCapacity > 0 ? Math.round(((totalCapacity - availableCapacity) / totalCapacity) * 100) : 0;

  const facilityRevenue = facilities.map((facility) => {
    const facilityBookings = bookings.filter(
      (booking) => booking.facilityId === facility.id && booking.status !== "declined",
    );
    const value = facilityBookings.reduce((sum, booking) => sum + booking.amount, 0);
    return {
      facility,
      value,
      qty: facilityBookings.reduce((sum, booking) => sum + booking.qtyQuintal, 0),
      pct:
        totalCapacity > 0
          ? Math.round(((facility.totalQuintal - facility.availableQuintal) / totalCapacity) * 100)
          : 0,
    };
  });

  const topFacility = facilityRevenue.reduce(
    (top, row) => (!top || row.value > top.value ? row : top),
    facilityRevenue[0],
  );

  return (
    <Page
      title="Revenue dashboard"
      subtitle="Storage rent collected, outstanding receivables and facility-wise revenue."
      action={
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            downloadCsv(
              "storage-revenue",
              facilityRevenue.map((row) => ({
                Facility: row.facility.name,
                "Booked revenue": row.value,
                "Quantity booked (qtl)": row.qty,
                "Occupancy %": occupancy,
              })),
            )
          }
        >
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      }
    >
      {loading ? (
        <PageSkeleton tiles={4} rows={4} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              label="Rent collected"
              value={compactINR(collected)}
              hint={`${storageInvoices.length} invoices raised`}
              tone="success"
              icon={<CircleDollarSign className="h-4 w-4" />}
            />
            <StatTile
              label="Outstanding"
              value={compactINR(outstanding)}
              hint="Pending settlements"
              tone="accent"
              icon={<Wallet className="h-4 w-4" />}
            />
            <StatTile
              label="Operating expenses"
              value={compactINR(expenses)}
              hint="Paid this period"
              tone="info"
            />
            <StatTile
              label="Occupancy"
              value={`${occupancy}%`}
              hint={`${activeBookings.length} active bookings`}
              tone="success"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Monthly rent revenue
                  </p>
                  <p className="tnum mt-1 text-[20px] font-bold leading-none">
                    {formatINR(revenueSeries.reduce((sum, point) => sum + point.value, 0))}
                  </p>
                </div>
                <span className="flex items-center gap-1 text-[11.5px] font-semibold text-success">
                  <ArrowUpRight className="h-3.5 w-3.5" /> +17% MoM
                </span>
              </div>
              <TrendArea data={revenueSeries} gradientId="storageRevenue" formatter={compactINR} />
            </Card>
            <Card>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                Revenue share by facility
              </p>
              <p className="mt-1 text-[13px] font-bold">Booked storage value</p>
              <TrendBars
                data={facilityRevenue.map((row) => ({
                  month: row.facility.name.split(" ")[0],
                  value: row.value,
                }))}
                formatter={compactINR}
              />
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <Card className="p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[15px] font-bold">Facility performance</h2>
                {topFacility ? <Badge tone="brand">Top: {topFacility.facility.name}</Badge> : null}
              </div>
              <div className="mt-4 flex flex-col gap-3">
                {facilityRevenue.map((row) => {
                  const max = Math.max(...facilityRevenue.map((item) => item.value), 1);
                  const pct = Math.round((row.value / max) * 100);
                  return (
                    <div key={row.facility.id}>
                      <div className="flex items-center justify-between gap-2 text-[12.5px]">
                        <span className="truncate font-semibold">{row.facility.name}</span>
                        <span className="tnum font-bold">{compactINR(row.value)}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-mint">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="tnum mt-1 text-[11px] text-muted">
                        {formatQty(row.qty)} booked · {row.facility.chambers.length} chambers ·{" "}
                        {formatINR(row.facility.ratePerQuintalMonth)}/qtl/month
                      </p>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[15px] font-bold">Recent payments</h2>
                <button
                  type="button"
                  onClick={() => navigate("/storage/payments")}
                  className="text-[12px] font-semibold text-brand dark:text-mintStrong"
                >
                  All payments
                </button>
              </div>
              <div className="mt-3 flex flex-col gap-2.5">
                {storagePayments.slice(0, 5).map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-line/70 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-semibold">{payment.party}</p>
                      <p className="tnum truncate text-[11px] text-muted">
                        {payment.reference} · due {formatDate(payment.dueDate)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="tnum text-[12.5px] font-bold">
                        {payment.direction === "incoming" ? "+" : "−"}
                        {formatINR(payment.amount)}
                      </span>
                      <Badge tone={paymentStatusTone[payment.status]}>{payment.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => navigate("/storage/analytics")}>
                  Reports &amp; analytics
                </Button>
                <Button size="sm" variant="outline" onClick={() => navigate("/storage/invoices")}>
                  <ReceiptText className="h-4 w-4" /> Invoices
                </Button>
              </div>
            </Card>
          </div>
        </>
      )}
    </Page>
  );
}
