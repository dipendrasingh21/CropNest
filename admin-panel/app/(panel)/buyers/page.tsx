"use client";

import { BadgeCheck, Ban, ClipboardList, Eye, Pencil, PlayCircle, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { DirectoryPage } from "@/components/admin/directory";
import type { FormField } from "@/components/admin/record-form";
import type { Column, TableFilter } from "@/components/kit/data-table";
import { ConfirmDialog } from "@/components/kit/overlays";
import { Avatar, StatusBadge } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { CROPS, STATES, type Buyer } from "@/lib/data";
import { formatDate, inrCompact, num } from "@/lib/format";
import { nextId } from "@/lib/ids";

const BUYER_STATES = [...STATES, "Delhi NCR"].sort();

const BUYER_FIELDS: FormField[] = [
  {
    name: "company",
    label: "Company / buyer name",
    required: true,
    placeholder: "e.g. Sahyadri Agro Foods",
    span: 2,
  },
  {
    name: "contactPerson",
    label: "Contact person",
    required: true,
    placeholder: "e.g. Priya Deshmukh",
  },
  {
    name: "businessType",
    label: "Business type",
    type: "select",
    options: ["Trader", "Processor", "Exporter", "Retail Chain", "Cooperative"],
  },
  { name: "phone", label: "Phone", type: "tel", required: true, placeholder: "+91 98765 43210" },
  {
    name: "email",
    label: "Email",
    type: "email",
    required: true,
    placeholder: "buyer@company.com",
  },
  { name: "city", label: "City", required: true, placeholder: "e.g. Mumbai" },
  { name: "state", label: "State", type: "select", options: BUYER_STATES },
  {
    name: "creditDays",
    label: "Credit terms",
    type: "select",
    options: ["7 days", "15 days", "21 days", "30 days", "45 days"],
  },
  {
    name: "interest",
    label: "Primary produce interest",
    type: "select",
    options: CROPS.map((c) => c.name),
  },
];

type ConfirmState = { type: "reject" | "suspend" | "reactivate"; buyer: Buyer } | null;

export default function BuyersPage() {
  const router = useRouter();
  const { data, addRecord, patch, setEntityVerification, setAccountStatus } = useAdmin();
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const orderStats = useMemo(() => {
    const map = new Map<string, { count: number; value: number }>();
    for (const order of data.orders) {
      const row = map.get(order.buyerId) ?? { count: 0, value: 0 };
      row.count += 1;
      row.value += order.value;
      map.set(order.buyerId, row);
    }
    return map;
  }, [data.orders]);

  const columns: Column<Buyer>[] = [
    {
      key: "company",
      header: "Buyer",
      sortValue: (b) => b.company,
      cell: (b) => (
        <div className="flex items-center gap-3">
          <Avatar name={b.company} size="sm" />
          <div className="min-w-0">
            <p className="max-w-56 truncate font-medium text-foreground">{b.company}</p>
            <p className="font-mono text-[11px] text-muted-foreground">{b.id}</p>
          </div>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact person",
      sortValue: (b) => b.contactPerson,
      cell: (b) => (
        <div className="leading-tight">
          <p>{b.contactPerson}</p>
          <p className="num text-[11px] text-muted-foreground">{b.phone}</p>
        </div>
      ),
    },
    {
      key: "type",
      header: "Business type",
      sortValue: (b) => b.businessType,
      cell: (b) => <StatusBadge status={b.businessType} tone="info" dot={false} />,
    },
    {
      key: "location",
      header: "Location",
      sortValue: (b) => b.state + b.city,
      cell: (b) => (
        <div className="leading-tight">
          <p>{b.city}</p>
          <p className="text-[11px] text-muted-foreground">{b.state}</p>
        </div>
      ),
    },
    {
      key: "registered",
      header: "Registered",
      sortValue: (b) => b.registeredOn,
      cell: (b) => <span className="num text-muted-foreground">{formatDate(b.registeredOn)}</span>,
    },
    {
      key: "kyc",
      header: "KYC",
      sortValue: (b) => b.kyc,
      cell: (b) => <StatusBadge status={b.kyc} />,
    },
    {
      key: "account",
      header: "Account",
      sortValue: (b) => b.account,
      cell: (b) => <StatusBadge status={b.account} />,
    },
    {
      key: "orders",
      header: "Orders",
      align: "right",
      sortValue: (b) => orderStats.get(b.id)?.count ?? 0,
      cell: (b) => (
        <div className="leading-tight">
          <p className="num font-medium">{num(orderStats.get(b.id)?.count ?? 0)}</p>
          <p className="num text-[11px] text-muted-foreground">
            {inrCompact(orderStats.get(b.id)?.value ?? 0)}
          </p>
        </div>
      ),
    },
  ];

  const filters: TableFilter<Buyer>[] = [
    {
      id: "type",
      label: "Business type",
      accessor: (b) => b.businessType,
      options: ["Trader", "Processor", "Exporter", "Retail Chain", "Cooperative"],
    },
    {
      id: "kyc",
      label: "KYC status",
      accessor: (b) => b.kyc,
      options: ["Verified", "Pending", "In Review", "Rejected"],
    },
    {
      id: "account",
      label: "Account",
      accessor: (b) => b.account,
      options: ["Active", "Pending", "Suspended"],
    },
  ];

  const verified = data.buyers.filter((b) => b.kyc === "Verified").length;
  const awaiting = data.buyers.filter((b) => b.kyc === "Pending" || b.kyc === "In Review").length;
  const gmv = data.orders.reduce((sum, o) => sum + o.value, 0);

  return (
    <>
      <DirectoryPage<Buyer>
        title="Buyer management"
        description="Traders, processors, exporters and retail chains buying from CropNest — KYC, purchase history and account standing."
        summary={[
          { label: "Registered buyers", value: num(data.buyers.length), hint: "Across 10 cities" },
          {
            label: "KYC verified",
            value: num(verified),
            tone: "brand",
            hint: `${Math.round((verified / data.buyers.length) * 100)}% of buyers`,
          },
          {
            label: "Awaiting review",
            value: num(awaiting),
            tone: "warning",
            hint: "Documents in the verification queue",
          },
          {
            label: "Order value booked",
            value: inrCompact(gmv),
            tone: "info",
            hint: `${num(data.orders.length)} orders placed`,
          },
        ]}
        rows={data.buyers}
        columns={columns}
        getRowId={(b) => b.id}
        searchText={(b) =>
          `${b.company} ${b.id} ${b.contactPerson} ${b.phone} ${b.email} ${b.city} ${b.state}`
        }
        searchPlaceholder="Search company, contact, city…"
        filters={filters}
        initialSort={{ key: "registered", dir: "desc" }}
        exportFileName="cropnest-buyers.csv"
        exportRow={(b) => ({
          "Buyer ID": b.id,
          Company: b.company,
          "Contact person": b.contactPerson,
          Phone: b.phone,
          Email: b.email,
          "Business type": b.businessType,
          City: b.city,
          State: b.state,
          "Registered on": b.registeredOn,
          KYC: b.kyc,
          Account: b.account,
          Orders: orderStats.get(b.id)?.count ?? 0,
        })}
        detailHref={(b) => `/buyers/${b.id}`}
        addLabel="Add buyer"
        add={{
          title: "Add a new buyer",
          description:
            "Register a buyer organisation. KYC must be approved before purchase orders can be placed.",
          fields: BUYER_FIELDS,
          submitLabel: "Create buyer",
          onSubmit: (v) => {
            addRecord(
              "buyers",
              {
                id: nextId("CN-BR-", data.buyers),
                company: v.company.trim(),
                contactPerson: v.contactPerson.trim(),
                phone: v.phone.trim(),
                email: v.email.trim(),
                businessType: v.businessType as Buyer["businessType"],
                city: v.city.trim(),
                state: v.state,
                registeredOn: new Date().toISOString().slice(0, 10),
                kyc: "Pending",
                account: "Pending",
                interests: [v.interest],
                creditDays: Number(v.creditDays.replace(/\D/g, "")) || 15,
              },
              {
                message: `${v.company.trim()} added as a buyer`,
                audit: { action: "Added buyer", module: "Buyers" },
              },
            );
            return undefined;
          },
        }}
        edit={{
          title: (b) => `Edit ${b.company}`,
          fields: BUYER_FIELDS,
          initialValues: (b) => ({
            company: b.company,
            contactPerson: b.contactPerson,
            businessType: b.businessType,
            phone: b.phone,
            email: b.email,
            city: b.city,
            state: BUYER_STATES.includes(b.state) ? b.state : BUYER_STATES[0],
            creditDays: `${b.creditDays} days`,
            interest: b.interests[0] ?? CROPS[0].name,
          }),
          onSubmit: (b, v) => {
            patch(
              "buyers",
              b.id,
              {
                company: v.company.trim(),
                contactPerson: v.contactPerson.trim(),
                businessType: v.businessType as Buyer["businessType"],
                phone: v.phone.trim(),
                email: v.email.trim(),
                city: v.city.trim(),
                state: v.state,
                creditDays: Number(v.creditDays.replace(/\D/g, "")) || b.creditDays,
                interests: [v.interest],
              },
              {
                message: `${v.company.trim()} updated`,
                audit: { action: "Edited buyer", module: "Buyers" },
              },
            );
            return undefined;
          },
        }}
        rowActions={(b, { edit, view }) => [
          { label: "View buyer", icon: <Eye />, onSelect: view },
          { label: "Edit details", icon: <Pencil />, onSelect: edit },
          {
            label: "Approve KYC",
            icon: <BadgeCheck />,
            hidden: b.kyc === "Verified",
            onSelect: () =>
              setEntityVerification({
                collection: "buyers",
                id: b.id,
                field: "kyc",
                decision: "Approved",
                label: b.company,
                module: "Buyers",
              }),
          },
          {
            label: "Reject KYC",
            icon: <XCircle />,
            tone: "danger",
            hidden: b.kyc === "Verified" || b.kyc === "Rejected",
            onSelect: () => setConfirm({ type: "reject", buyer: b }),
          },
          {
            label: "Suspend account",
            icon: <Ban />,
            tone: "danger",
            hidden: b.account !== "Active",
            onSelect: () => setConfirm({ type: "suspend", buyer: b }),
          },
          {
            label: "Reactivate account",
            icon: <PlayCircle />,
            hidden: b.account === "Active",
            onSelect: () => setConfirm({ type: "reactivate", buyer: b }),
          },
          {
            label: "View purchase orders",
            icon: <ClipboardList />,
            onSelect: () => router.push(`/orders?buyer=${b.id}`),
          },
        ]}
      />

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={
          confirm?.type === "reject"
            ? `Reject KYC for ${confirm.buyer.company}?`
            : confirm?.type === "suspend"
              ? `Suspend ${confirm?.buyer.company ?? ""}?`
              : `Reactivate ${confirm?.buyer.company ?? ""}?`
        }
        description={
          confirm?.type === "reject"
            ? "The buyer will be notified and cannot place purchase orders until KYC is approved."
            : confirm?.type === "suspend"
              ? "Suspended buyers lose access to listings, bidding and order placement."
              : "The buyer regains access to listings, orders and settlements."
        }
        confirmLabel={
          confirm?.type === "reject"
            ? "Reject KYC"
            : confirm?.type === "suspend"
              ? "Suspend account"
              : "Reactivate account"
        }
        tone={confirm?.type === "reactivate" ? "default" : "danger"}
        requireReason={confirm?.type === "reject"}
        reasonLabel="Rejection reason"
        reasonPlaceholder="e.g. GST certificate does not match the registered entity name."
        onConfirm={(reason) => {
          if (!confirm) return;
          if (confirm.type === "reject") {
            setEntityVerification({
              collection: "buyers",
              id: confirm.buyer.id,
              field: "kyc",
              decision: "Rejected",
              label: confirm.buyer.company,
              module: "Buyers",
              reason,
            });
          } else {
            setAccountStatus({
              collection: "buyers",
              id: confirm.buyer.id,
              account: confirm.type === "suspend" ? "Suspended" : "Active",
              label: confirm.buyer.company,
              module: "Buyers",
            });
          }
          setConfirm(null);
        }}
      />
    </>
  );
}
