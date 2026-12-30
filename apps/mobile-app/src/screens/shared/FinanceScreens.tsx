import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileText,
  ReceiptText,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { TrendBars } from "../../components/charts";
import { Badge, Button, Card, EmptyState, Sheet, StatTile } from "../../components/ui";
import { buyerSpendTrend, revenueTrend, TODAY, transporterEarnings } from "../../data/mock";
import { downloadCsv } from "../../lib/csv";
import {
  invoiceStatusTone,
  invoiceSubtotal,
  invoiceTax,
  invoiceTotal,
  paymentStatusTone,
} from "../../lib/finance";
import { compactINR, formatDate, formatINR } from "../../lib/format";
import { useStore, type Order, type TransportLoad } from "../../store/store";
import type { Invoice, Payment, Transaction } from "../../types";
import { DataTable, type DataColumn } from "./DataTable";
import { InfoGrid } from "./Detail";
import { Page } from "./Page";

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const paymentLabel: Record<Payment["status"], string> = {
  paid: "Paid",
  pending: "Pending",
  processing: "Processing",
  failed: "Failed",
};

function useScopedPayments() {
  const { role, payments } = useStore();
  return useMemo(() => payments.filter((item) => item.role === role), [payments, role]);
}

/* ------------------------------ Payments overview ----------------------------- */

export function PaymentsOverviewScreen() {
  const { role, payments, transactions, update, create, makeId, toast } = useStore();
  const scoped = useScopedPayments();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  const selected = payments.find((item) => item.id === selectedId) ?? null;
  const paying = payments.find((item) => item.id === payingId) ?? null;

  if (!role) return null;

  const inflow = scoped.filter((item) => item.direction === "incoming");
  const outflow = scoped.filter((item) => item.direction === "outgoing");
  const received = sum(inflow.filter((item) => item.status === "paid").map((item) => item.amount));
  const receivable = sum(
    inflow
      .filter((item) => item.status === "pending" || item.status === "processing")
      .map((item) => item.amount),
  );
  const paidOut = sum(outflow.filter((item) => item.status === "paid").map((item) => item.amount));
  const pendingCount = scoped.filter(
    (item) => item.status === "pending" || item.status === "processing",
  ).length;

  const volumeSeries =
    role === "buyer"
      ? buyerSpendTrend
      : role === "transporter"
        ? transporterEarnings
        : revenueTrend;

  const markPaid = (payment: Payment) => {
    update("payments", payment.id, { status: "paid", paidOn: TODAY });
    const roleTxns = transactions.filter((item) => item.role === role);
    const latestBalance = roleTxns[0]?.balance ?? 0;
    const isIncoming = payment.direction === "incoming";
    create("transactions", {
      id: makeId(
        "TXN",
        transactions.map((item) => item.id),
      ),
      role,
      date: TODAY,
      description: `${isIncoming ? "Received from" : "Paid to"} ${payment.party}`,
      reference: payment.reference,
      direction: isIncoming ? "credit" : "debit",
      amount: payment.amount,
      balance: isIncoming ? latestBalance + payment.amount : latestBalance - payment.amount,
      status: "completed",
    });
    toast(`Payment ${payment.id} marked as ${isIncoming ? "received" : "paid"}`);
    setPayingId(null);
  };

  const columns: DataColumn<Payment>[] = [
    {
      key: "party",
      header: "Party",
      primary: true,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
              row.direction === "incoming" ? "bg-success/10 text-success" : "bg-info/10 text-info"
            }`}
          >
            {row.direction === "incoming" ? (
              <ArrowDownLeft className="h-4 w-4" />
            ) : (
              <ArrowUpRight className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{row.party}</p>
            <p className="truncate text-[11px] text-muted">{row.note}</p>
          </div>
        </div>
      ),
      sortValue: (row) => row.party,
      csv: (row) => row.party,
    },
    {
      key: "amount",
      header: "Amount",
      render: (row) => (
        <span
          className={`tnum font-bold ${row.direction === "incoming" ? "text-success" : "text-ink"}`}
        >
          {row.direction === "incoming" ? "+" : "−"}
          {formatINR(row.amount)}
        </span>
      ),
      sortValue: (row) => row.amount,
      csv: (row) => row.amount,
    },
    {
      key: "method",
      header: "Method",
      render: (row) => <span className="text-[12.5px]">{row.method}</span>,
      sortValue: (row) => row.method,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={paymentStatusTone[row.status]}>{paymentLabel[row.status]}</Badge>
      ),
      sortValue: (row) => row.status,
    },
    {
      key: "dueDate",
      header: "Due",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.dueDate)}</span>,
      sortValue: (row) => row.dueDate,
    },
    {
      key: "reference",
      header: "Reference",
      render: (row) => <span className="tnum text-[12px] text-muted">{row.reference}</span>,
      sortValue: (row) => row.reference,
    },
  ];

  return (
    <Page
      title="Payments overview"
      subtitle="Escrow-style milestones, receivables and payouts — simulated for this demo."
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Received"
          value={compactINR(received)}
          hint={`${inflow.length} incoming payments`}
          tone="success"
          icon={<ArrowDownLeft className="h-4 w-4" />}
        />
        <StatTile
          label="Receivable"
          value={compactINR(receivable)}
          hint={`${pendingCount} awaiting settlement`}
          tone="accent"
          icon={<Wallet className="h-4 w-4" />}
        />
        <StatTile
          label="Paid out"
          value={compactINR(paidOut)}
          hint={`${outflow.length} outgoing payments`}
          tone="info"
          icon={<ArrowUpRight className="h-4 w-4" />}
        />
        <StatTile
          label="Records"
          value={String(scoped.length)}
          hint="All payments in your workspace"
        />
      </div>

      <Card>
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Payment volume
            </p>
            <p className="tnum mt-1 text-[20px] font-bold leading-none">
              {formatINR(sum(volumeSeries.map((point) => point.value)))}
            </p>
          </div>
          <span className="text-[11.5px] font-medium text-muted">Last 6 months · mock data</span>
        </div>
        <TrendBars data={volumeSeries} formatter={compactINR} />
      </Card>

      <DataTable
        rows={scoped}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => setSelectedId(row.id)}
        searchText={(row) => `${row.party} ${row.reference} ${row.note} ${row.id}`}
        searchPlaceholder="Search party, note or reference"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "paid", label: "Paid" },
              { value: "pending", label: "Pending" },
              { value: "processing", label: "Processing" },
              { value: "failed", label: "Failed" },
            ],
            getValue: (row) => row.status,
          },
          {
            key: "direction",
            label: "directions",
            options: [
              { value: "incoming", label: "Incoming" },
              { value: "outgoing", label: "Outgoing" },
            ],
            getValue: (row) => row.direction,
          },
        ]}
        exportName={`${role}-payments`}
        empty={{
          title: "No payments yet",
          body: "Payments raised on your orders and invoices will show up here.",
        }}
      />

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Payment ${selected.id}` : "Payment"}
        subtitle={selected?.note}
      >
        {selected ? (
          <div className="flex flex-col gap-4">
            <InfoGrid
              items={[
                { label: "Party", value: selected.party },
                { label: "Amount", value: formatINR(selected.amount) },
                {
                  label: "Direction",
                  value: selected.direction === "incoming" ? "Incoming" : "Outgoing",
                },
                {
                  label: "Status",
                  value: (
                    <Badge tone={paymentStatusTone[selected.status]}>
                      {paymentLabel[selected.status]}
                    </Badge>
                  ),
                },
                { label: "Method", value: selected.method },
                { label: "Reference", value: selected.reference },
                { label: "Due date", value: formatDate(selected.dueDate) },
                {
                  label: "Settled on",
                  value: selected.paidOn ? formatDate(selected.paidOn) : "Not settled yet",
                },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              {selected.invoiceId ? (
                <Link
                  to={`/${role}/invoices/${selected.invoiceId}`}
                  onClick={() => setSelectedId(null)}
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink transition hover:bg-surface2"
                >
                  <FileText className="h-4 w-4" /> View invoice
                </Link>
              ) : null}
              {selected.orderId ? (
                <Link
                  to={`/${role}/orders/${selected.orderId}`}
                  onClick={() => setSelectedId(null)}
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink transition hover:bg-surface2"
                >
                  <ReceiptText className="h-4 w-4" /> View order
                </Link>
              ) : null}
            </div>
            {selected.status === "pending" || selected.status === "processing" ? (
              <Button full size="lg" onClick={() => setPayingId(selected.id)}>
                <CheckCircle2 className="h-4 w-4" />
                {selected.direction === "incoming" ? "Mark as received" : "Mark as paid"}
              </Button>
            ) : null}
          </div>
        ) : null}
      </Sheet>

      <Sheet
        open={Boolean(paying)}
        onClose={() => setPayingId(null)}
        title={paying ? `Confirm settlement · ${paying.id}` : "Confirm settlement"}
        subtitle="This is a simulated settlement. No real money is moved in the demo."
      >
        {paying ? (
          <div className="flex flex-col gap-4">
            <InfoGrid
              items={[
                { label: "Party", value: paying.party },
                { label: "Amount", value: formatINR(paying.amount) },
                { label: "Reference", value: paying.reference },
                { label: "Method", value: paying.method },
              ]}
            />
            <div className="flex gap-2">
              <Button variant="outline" full onClick={() => setPayingId(null)}>
                Cancel
              </Button>
              <Button full onClick={() => markPaid(paying)}>
                {paying.direction === "incoming" ? "Mark received" : "Mark paid"}
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>
    </Page>
  );
}

/* --------------------------------- Transactions -------------------------------- */

export function TransactionsScreen() {
  const { role, transactions } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const scoped = useMemo(
    () => transactions.filter((item) => item.role === role),
    [transactions, role],
  );
  const selected = transactions.find((item) => item.id === selectedId) ?? null;

  if (!role) return null;

  const credited = sum(
    scoped.filter((item) => item.direction === "credit").map((item) => item.amount),
  );
  const debited = sum(
    scoped.filter((item) => item.direction === "debit").map((item) => item.amount),
  );
  const latest = [...scoped].sort((a, b) => b.date.localeCompare(a.date))[0];

  const columns: DataColumn<Transaction>[] = [
    {
      key: "description",
      header: "Transaction",
      primary: true,
      render: (row) => (
        <div className="min-w-0">
          <p className="text-[13px] font-semibold">{row.description}</p>
          <p className="tnum text-[11px] text-muted">
            {row.reference} · {formatDate(row.date)}
          </p>
        </div>
      ),
      sortValue: (row) => row.description,
      csv: (row) => row.description,
    },
    {
      key: "direction",
      header: "Type",
      render: (row) => (
        <Badge tone={row.direction === "credit" ? "success" : "info"}>
          {row.direction === "credit" ? "Credit" : "Debit"}
        </Badge>
      ),
      sortValue: (row) => row.direction,
    },
    {
      key: "amount",
      header: "Amount",
      render: (row) => (
        <span
          className={`tnum font-bold ${row.direction === "credit" ? "text-success" : "text-ink"}`}
        >
          {row.direction === "credit" ? "+" : "−"}
          {formatINR(row.amount)}
        </span>
      ),
      sortValue: (row) => row.amount,
      csv: (row) => row.amount,
    },
    {
      key: "balance",
      header: "Balance",
      render: (row) => <span className="tnum text-[12.5px]">{formatINR(row.balance)}</span>,
      sortValue: (row) => row.balance,
    },
    {
      key: "date",
      header: "Date",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.date)}</span>,
      sortValue: (row) => row.date,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={row.status === "completed" ? "success" : "warning"}>
          {row.status === "completed" ? "Completed" : "Pending"}
        </Badge>
      ),
      sortValue: (row) => row.status,
    },
  ];

  return (
    <Page
      title="Transaction history"
      subtitle="Every credit and debit on your CropNest wallet — simulated in this demo."
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Total credited"
          value={compactINR(credited)}
          tone="success"
          icon={<ArrowDownLeft className="h-4 w-4" />}
        />
        <StatTile
          label="Total debited"
          value={compactINR(debited)}
          tone="info"
          icon={<ArrowUpRight className="h-4 w-4" />}
        />
        <StatTile
          label="Latest balance"
          value={formatINR(latest?.balance ?? 0)}
          hint="Running wallet balance"
        />
        <StatTile
          label="Entries"
          value={String(scoped.length)}
          hint="Ledger records"
          tone="accent"
          icon={<ArrowLeftRight className="h-4 w-4" />}
        />
      </div>

      <DataTable
        rows={scoped}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => setSelectedId(row.id)}
        searchText={(row) => `${row.description} ${row.reference} ${row.id}`}
        searchPlaceholder="Search description or reference"
        filters={[
          {
            key: "direction",
            label: "types",
            options: [
              { value: "credit", label: "Credit" },
              { value: "debit", label: "Debit" },
            ],
            getValue: (row) => row.direction,
          },
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "completed", label: "Completed" },
              { value: "pending", label: "Pending" },
            ],
            getValue: (row) => row.status,
          },
        ]}
        exportName={`${role}-transactions`}
        empty={{
          title: "No transactions yet",
          body: "Credits and debits will appear once a payment settles.",
        }}
      />

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Transaction ${selected.id}` : "Transaction"}
      >
        {selected ? (
          <InfoGrid
            items={[
              { label: "Description", value: selected.description },
              { label: "Reference", value: selected.reference },
              { label: "Amount", value: formatINR(selected.amount) },
              { label: "Type", value: selected.direction === "credit" ? "Credit" : "Debit" },
              { label: "Date", value: formatDate(selected.date) },
              { label: "Balance after", value: formatINR(selected.balance) },
              { label: "Status", value: selected.status === "completed" ? "Completed" : "Pending" },
            ]}
          />
        ) : null}
      </Sheet>
    </Page>
  );
}

/* ---------------------------------- Invoices ---------------------------------- */

export function InvoicesScreen() {
  const { role, invoices } = useStore();
  const navigate = useNavigate();
  const scoped = useMemo(() => invoices.filter((item) => item.role === role), [invoices, role]);

  if (!role) return null;

  const billed = sum(scoped.map((item) => invoiceTotal(item)));
  const outstanding = sum(
    scoped
      .filter((item) => item.status === "pending" || item.status === "overdue")
      .map((item) => invoiceTotal(item)),
  );
  const paidCount = scoped.filter((item) => item.status === "paid").length;
  const overdueCount = scoped.filter((item) => item.status === "overdue").length;

  const columns: DataColumn<Invoice>[] = [
    {
      key: "number",
      header: "Invoice",
      primary: true,
      render: (row) => (
        <div>
          <p className="tnum text-[13px] font-bold">{row.number}</p>
          <p className="text-[11px] text-muted">
            {row.lines.length} line item{row.lines.length > 1 ? "s" : ""}
          </p>
        </div>
      ),
      sortValue: (row) => row.number,
    },
    {
      key: "party",
      header: "Billed to / by",
      render: (row) => <span className="text-[13px] font-medium">{row.party}</span>,
      sortValue: (row) => row.party,
    },
    {
      key: "issuedOn",
      header: "Issued",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.issuedOn)}</span>,
      sortValue: (row) => row.issuedOn,
    },
    {
      key: "dueDate",
      header: "Due",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.dueDate)}</span>,
      sortValue: (row) => row.dueDate,
    },
    {
      key: "total",
      header: "Total",
      render: (row) => <span className="tnum font-bold">{formatINR(invoiceTotal(row))}</span>,
      sortValue: (row) => invoiceTotal(row),
      csv: (row) => invoiceTotal(row),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={invoiceStatusTone[row.status]}>
          {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
        </Badge>
      ),
      sortValue: (row) => row.status,
    },
  ];

  return (
    <Page
      title="Invoices"
      subtitle="GST-ready invoices for your orders, storage rent and freight — generated from demo data."
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Total billed"
          value={compactINR(billed)}
          hint={`${scoped.length} invoices`}
        />
        <StatTile
          label="Outstanding"
          value={compactINR(outstanding)}
          hint={`${overdueCount} overdue`}
          tone="accent"
          icon={<ReceiptText className="h-4 w-4" />}
        />
        <StatTile label="Paid" value={String(paidCount)} hint="Settled invoices" tone="success" />
        <StatTile label="Overdue" value={String(overdueCount)} hint="Needs follow-up" tone="info" />
      </div>

      <DataTable
        rows={scoped}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => navigate(`/${role}/invoices/${row.id}`)}
        searchText={(row) => `${row.number} ${row.party} ${row.orderId ?? ""}`}
        searchPlaceholder="Search invoice number or party"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "paid", label: "Paid" },
              { value: "pending", label: "Pending" },
              { value: "overdue", label: "Overdue" },
              { value: "draft", label: "Draft" },
            ],
            getValue: (row) => row.status,
          },
        ]}
        exportName={`${role}-invoices`}
        empty={{
          title: "No invoices yet",
          body: "Invoices appear here after an order, booking or trip is confirmed.",
        }}
      />
    </Page>
  );
}

export function InvoiceDetailsScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role, profile, invoices, update, toast } = useStore();
  const invoice = invoices.find((item) => item.id === id && item.role === role);

  if (!role || !profile) return null;

  if (!invoice) {
    return (
      <Page
        title="Invoice not found"
        subtitle={`No invoice matches ${id ?? "this link"} in your workspace.`}
      >
        <EmptyState
          icon={<ReceiptText className="h-5 w-5" />}
          title="We couldn't find that invoice"
          body="It may have been removed, or it belongs to a different role workspace."
          action={
            <Button size="sm" onClick={() => navigate(`/${role}/invoices`)}>
              Back to invoices
            </Button>
          }
        />
      </Page>
    );
  }

  const subtotal = invoiceSubtotal(invoice);
  const tax = invoiceTax(invoice);
  const total = invoiceTotal(invoice);
  const statusLabel = invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1);

  const download = () => {
    downloadCsv(`${invoice.number}.csv`, [
      ...invoice.lines.map((line) => ({
        Description: line.description,
        Quantity: line.qty,
        Unit: line.unit,
        Rate: line.rate,
        Amount: line.qty * line.rate,
      })),
      { Description: "Subtotal", Quantity: "", Unit: "", Rate: "", Amount: subtotal },
      { Description: `GST (${invoice.taxPct}%)`, Quantity: "", Unit: "", Rate: "", Amount: tax },
      { Description: "Total", Quantity: "", Unit: "", Rate: "", Amount: total },
    ]);
  };

  const markPaid = () => {
    update("invoices", invoice.id, { status: "paid" });
    toast(`Invoice ${invoice.number} marked as paid`);
  };

  return (
    <Page
      title={`Invoice ${invoice.number}`}
      subtitle={`Issued ${formatDate(invoice.issuedOn)} · due ${formatDate(invoice.dueDate)}`}
      extraCrumbs={[{ label: "Invoices", to: `/${role}/invoices` }, { label: invoice.number }]}
      action={
        <>
          <Button size="sm" variant="outline" onClick={download}>
            <Download className="h-4 w-4" /> Download CSV
          </Button>
          {invoice.status !== "paid" ? (
            <Button size="sm" onClick={markPaid}>
              <CheckCircle2 className="h-4 w-4" /> Mark as paid
            </Button>
          ) : null}
        </>
      }
    >
      <Card className="p-5 lg:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line/70 pb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">From</p>
            <p className="mt-1 text-[15px] font-bold">{profile.org}</p>
            <p className="text-[12.5px] text-muted">{profile.place}</p>
            <p className="text-[12.5px] text-muted">
              GSTIN: {invoice.partyGstin ? "see buyer" : "Not registered (demo)"}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Invoice</p>
            <p className="tnum mt-1 text-[17px] font-extrabold">{invoice.number}</p>
            <div className="mt-2 flex justify-end">
              <Badge tone={invoiceStatusTone[invoice.status]}>{statusLabel}</Badge>
            </div>
          </div>
        </div>

        <div className="grid gap-5 border-b border-line/70 py-5 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {role === "buyer" ? "Billed by" : "Billed to"}
            </p>
            <p className="mt-1 text-[14px] font-bold">{invoice.party}</p>
            {invoice.partyGstin ? (
              <p className="text-[12.5px] text-muted">GSTIN: {invoice.partyGstin}</p>
            ) : null}
          </div>
          <div className="sm:text-right">
            <InfoGrid
              columns={1}
              items={[
                { label: "Issued on", value: formatDate(invoice.issuedOn) },
                { label: "Due date", value: formatDate(invoice.dueDate) },
                invoice.orderId
                  ? { label: "Linked order", value: invoice.orderId }
                  : { label: "Payment terms", value: "Escrow · simulated" },
              ]}
            />
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[480px] text-left">
            <thead>
              <tr className="border-b border-line/70 text-[11px] font-semibold uppercase tracking-wide text-muted">
                <th className="py-2 pr-3">Description</th>
                <th className="py-2 pr-3 text-right">Qty</th>
                <th className="py-2 pr-3 text-right">Rate</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines.map((line, index) => (
                <tr
                  key={`${line.description}-${index}`}
                  className="border-b border-line/40 text-[13px]"
                >
                  <td className="py-3 pr-3 font-medium">{line.description}</td>
                  <td className="tnum py-3 pr-3 text-right whitespace-nowrap">
                    {line.qty} {line.unit}
                  </td>
                  <td className="tnum py-3 pr-3 text-right">{formatINR(line.rate)}</td>
                  <td className="tnum py-3 text-right font-semibold">
                    {formatINR(line.qty * line.rate)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 ml-auto flex max-w-xs flex-col gap-2 text-[13px]">
          <div className="flex justify-between">
            <span className="text-muted">Subtotal</span>
            <span className="tnum font-semibold">{formatINR(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">GST ({invoice.taxPct}%)</span>
            <span className="tnum font-semibold">{formatINR(tax)}</span>
          </div>
          <div className="flex justify-between border-t border-line/70 pt-2 text-[15px] font-bold">
            <span>Total</span>
            <span className="tnum">{formatINR(total)}</span>
          </div>
        </div>

        <p className="mt-5 rounded-2xl bg-surface2/70 px-4 py-3 text-[12px] leading-relaxed text-muted">
          {invoice.notes ??
            "Payments are simulated in this frontend demo. No real money is transferred."}
        </p>
      </Card>
    </Page>
  );
}

export type { Order, TransportLoad };
