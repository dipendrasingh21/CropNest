"use client";

import { ArrowLeft, BadgeCheck, Ban, PlayCircle, ShieldCheck, XCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SummaryStrip } from "@/components/admin/directory";
import { useLookups } from "@/components/admin/lookups";
import { builderForProfile } from "@/components/admin/profile/registry";
import type { ProfileModel } from "@/components/admin/profile/types";
import { Breadcrumbs } from "@/components/kit/page-header";
import { ConfirmDialog } from "@/components/kit/overlays";
import { Avatar, Card, EmptyState, StatusBadge, Tabs } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { Button } from "@/components/ui/button";
import type { VerificationType } from "@/lib/data";

export type RoleKey = "farmer" | "buyer" | "storage-owner" | "transporter" | "fpo";

type RoleMeta = {
  plural: string;
  singular: string;
  basePath: string;
  verificationType: VerificationType;
  collection: "farmers" | "buyers" | "storageOwners" | "transporters" | "fpos";
  field: "kyc" | "verified";
  accountCollection: "farmers" | "buyers" | "storageOwners" | "transporters" | "fpos";
  module: string;
  verifyLabel: string;
};

const ROLE_META: Record<RoleKey, RoleMeta> = {
  farmer: {
    plural: "Farmers",
    singular: "farmer",
    basePath: "/farmers",
    verificationType: "Farmer KYC",
    collection: "farmers",
    field: "kyc",
    accountCollection: "farmers",
    module: "Farmers",
    verifyLabel: "KYC",
  },
  buyer: {
    plural: "Buyers",
    singular: "buyer",
    basePath: "/buyers",
    verificationType: "Buyer KYC",
    collection: "buyers",
    field: "kyc",
    accountCollection: "buyers",
    module: "Buyers",
    verifyLabel: "KYC",
  },
  "storage-owner": {
    plural: "Storage Owners",
    singular: "storage owner",
    basePath: "/storage-owners",
    verificationType: "Storage Owner",
    collection: "storageOwners",
    field: "verified",
    accountCollection: "storageOwners",
    module: "Storage Owners",
    verifyLabel: "verification",
  },
  transporter: {
    plural: "Transporters",
    singular: "transporter",
    basePath: "/transporters",
    verificationType: "Transporter",
    collection: "transporters",
    field: "verified",
    accountCollection: "transporters",
    module: "Transporters",
    verifyLabel: "verification",
  },
  fpo: {
    plural: "FPO Management",
    singular: "FPO",
    basePath: "/fpos",
    verificationType: "FPO",
    collection: "fpos",
    field: "verified",
    accountCollection: "fpos",
    module: "FPO Management",
    verifyLabel: "verification",
  },
};

export function RoleProfile({ role, id }: { role: RoleKey; id: string }) {
  const { data, setEntityVerification, setAccountStatus } = useAdmin();
  const lookups = useLookups(data);
  const meta = ROLE_META[role];
  const [tab, setTab] = useState("overview");
  const [confirm, setConfirm] = useState<"reject" | "suspend" | "activate" | null>(null);

  useEffect(() => {
    setTab(new URLSearchParams(window.location.search).get("tab") ?? "overview");
  }, [id, role]);

  const record =
    role === "farmer"
      ? data.farmers.find((r) => r.id === id)
      : role === "buyer"
        ? data.buyers.find((r) => r.id === id)
        : role === "storage-owner"
          ? data.storageOwners.find((r) => r.id === id)
          : role === "transporter"
            ? data.transporters.find((r) => r.id === id)
            : data.fpos.find((r) => r.id === id);

  const backLink = (
    <Link
      href={meta.basePath}
      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      Back to {meta.plural.toLowerCase()}
    </Link>
  );

  if (!record) {
    return (
      <div className="space-y-5">
        <Breadcrumbs crumbs={[{ label: meta.plural, href: meta.basePath }, { label: id }]} />
        <Card>
          <EmptyState
            title={`${meta.singular} record not found`}
            description={`No record matches ${id}. It may have been removed, or the link may be incorrect.`}
            action={
              <Link
                href={meta.basePath}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
              >
                <ArrowLeft className="size-4" />
                Back to {meta.plural.toLowerCase()}
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const statusValue = (record as unknown as Record<string, string>)[meta.field] ?? "Pending";
  const accountValue = (record as unknown as { account?: string }).account ?? "Pending";
  const model: ProfileModel = builderForProfile(role, data, record, lookups);
  const activeSlug = model.tabs.some((t) => t.slug === tab) ? tab : model.tabs[0].slug;
  const activeTab = model.tabs.find((t) => t.slug === activeSlug) ?? model.tabs[0];

  const changeTab = (next: string) => {
    setTab(next);
    window.history.replaceState(null, "", `${window.location.pathname}?tab=${next}`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2">
        <Breadcrumbs
          crumbs={[{ label: meta.plural, href: meta.basePath }, { label: model.name }]}
        />
        {backLink}
      </div>

      <Card className="rise overflow-hidden">
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <Avatar name={model.name} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[22px] leading-tight font-semibold tracking-[-0.025em] text-foreground sm:text-2xl">
                  {model.name}
                </h1>
                {model.badges.map((b) => (
                  <StatusBadge key={b.label} status={b.label} tone={b.tone} />
                ))}
              </div>
              <p className="mt-1.5 font-mono text-xs text-muted-foreground">
                {model.id} · {model.roleLabel}
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                {model.meta.join(" · ")}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {statusValue !== "Verified" ? (
              <Button
                size="lg"
                onClick={() =>
                  setEntityVerification({
                    collection: meta.collection,
                    id: record.id,
                    field: meta.field,
                    decision: "Approved",
                    label: model.name,
                    module: meta.module,
                  })
                }
              >
                <BadgeCheck className="size-4" />
                Approve {meta.verifyLabel}
              </Button>
            ) : (
              <span className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-soft px-3 text-[13px] font-medium text-brand-ink">
                <ShieldCheck className="size-4" />
                {meta.verifyLabel === "KYC" ? "KYC verified" : "Verification complete"}
              </span>
            )}
            {statusValue !== "Verified" && statusValue !== "Rejected" ? (
              <Button variant="outline" size="lg" onClick={() => setConfirm("reject")}>
                <XCircle className="size-4" />
                Reject
              </Button>
            ) : null}
            {accountValue === "Active" ? (
              <Button
                variant="outline"
                size="lg"
                onClick={() => setConfirm("suspend")}
                className="text-danger-ink hover:bg-danger-soft"
              >
                <Ban className="size-4" />
                Suspend
              </Button>
            ) : (
              <Button variant="outline" size="lg" onClick={() => setConfirm("activate")}>
                <PlayCircle className="size-4" />
                {accountValue === "Suspended" ? "Reactivate" : "Activate account"}
              </Button>
            )}
          </div>
        </div>
      </Card>

      <SummaryStrip items={model.summary} />

      <div>
        <Tabs
          ariaLabel={`${model.roleLabel} profile sections`}
          value={activeSlug}
          onChange={changeTab}
          tabs={model.tabs.map((t) => ({ value: t.slug, label: t.label }))}
        />
        <div className="rise mt-4" role="tabpanel">
          {activeTab.content}
        </div>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={
          confirm === "reject"
            ? `Reject ${meta.verifyLabel} for ${model.name}?`
            : confirm === "suspend"
              ? `Suspend ${model.name}?`
              : `Activate ${model.name}?`
        }
        description={
          confirm === "reject"
            ? "The applicant is notified with your reason and must re-submit documents before trading again."
            : confirm === "suspend"
              ? "The account is restricted immediately and existing records stay visible for audit."
              : "The account regains access to trading, bookings and payouts."
        }
        confirmLabel={
          confirm === "reject"
            ? `Reject ${meta.verifyLabel}`
            : confirm === "suspend"
              ? "Suspend account"
              : "Activate account"
        }
        tone={confirm === "reject" || confirm === "suspend" ? "danger" : "default"}
        requireReason={confirm === "reject"}
        reasonLabel="Rejection reason"
        reasonPlaceholder="Explain briefly why the documents were rejected…"
        onConfirm={(reason) => {
          if (confirm === "reject") {
            setEntityVerification({
              collection: meta.collection,
              id: record.id,
              field: meta.field,
              decision: "Rejected",
              label: model.name,
              module: meta.module,
              reason,
            });
          } else if (confirm === "suspend" || confirm === "activate") {
            setAccountStatus({
              collection: meta.accountCollection,
              id: record.id,
              account: confirm === "suspend" ? "Suspended" : "Active",
              label: model.name,
              module: meta.module,
            });
          }
          setConfirm(null);
        }}
      />
    </div>
  );
}
