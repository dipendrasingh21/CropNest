"use client";

import { Eye } from "lucide-react";
import { useState } from "react";
import { SummaryStrip } from "@/components/admin/directory";
import { DefinitionGrid, SectionCard } from "@/components/admin/profile/profile-sections";
import { DataTable, type Column, type TableFilter } from "@/components/kit/data-table";
import { Drawer } from "@/components/kit/overlays";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import { Avatar, StatusBadge } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import type { AuditLog } from "@/lib/data";
import { formatDateTime, num, timeAgo } from "@/lib/format";

export default function AuditLogsPage() {
  const { data } = useAdmin();
  const [openId, setOpenId] = useState<string | null>(null);
  const selected = openId ? (data.auditLogs.find((l) => l.id === openId) ?? null) : null;

  const admins = Array.from(new Set(data.auditLogs.map((l) => l.admin)));
  const modules = Array.from(new Set(data.auditLogs.map((l) => l.module)));
  const actions = Array.from(new Set(data.auditLogs.map((l) => l.action)));
  const today = data.auditLogs.filter(
    (l) => timeAgo(l.at).includes("m ago") || timeAgo(l.at).includes("h ago"),
  ).length;

  const columns: Column<AuditLog>[] = [
    {
      key: "id",
      header: "Activity ID",
      sortValue: (l) => l.id,
      cell: (l) => <span className="font-mono text-xs font-medium text-foreground">{l.id}</span>,
    },
    {
      key: "admin",
      header: "Admin user",
      sortValue: (l) => l.admin,
      cell: (l) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={l.admin} size="xs" />
          <span className="font-medium text-foreground">{l.admin}</span>
        </div>
      ),
    },
    {
      key: "action",
      header: "Action performed",
      sortValue: (l) => l.action,
      cell: (l) => <StatusBadge status={l.action} tone="neutral" dot={false} />,
    },
    { key: "module", header: "Target module", sortValue: (l) => l.module, cell: (l) => l.module },
    {
      key: "description",
      header: "Description",
      cell: (l) => <p className="max-w-72 truncate text-muted-foreground">{l.description}</p>,
      className: "hidden xl:table-cell",
    },
    {
      key: "at",
      header: "Date and time",
      sortValue: (l) => l.at,
      cell: (l) => (
        <div className="leading-tight">
          <p className="num">{formatDateTime(l.at)}</p>
          <p className="text-[11px] text-muted-foreground">{timeAgo(l.at)}</p>
        </div>
      ),
    },
  ];

  const filters: TableFilter<AuditLog>[] = [
    { id: "admin", label: "Admin", accessor: (l) => l.admin, options: admins },
    { id: "module", label: "Module", accessor: (l) => l.module, options: modules },
    { id: "action", label: "Action", accessor: (l) => l.action, options: actions },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit logs"
        description="Immutable trail of every administrative action — who changed what, in which module, and when."
        meta={<DemoDataBadge />}
      />

      <SummaryStrip
        items={[
          { label: "Recorded activities", value: num(data.auditLogs.length), hint: "Newest first" },
          {
            label: "Last 24 hours",
            value: num(today),
            tone: "brand",
            hint: "Including live actions from this session",
          },
          {
            label: "Admin users",
            value: num(admins.length),
            tone: "info",
            hint: admins.join(", "),
          },
          {
            label: "Modules covered",
            value: num(modules.length),
            tone: "neutral",
            hint: "Across the admin console",
          },
        ]}
      />

      <DataTable<AuditLog>
        rows={data.auditLogs}
        columns={columns}
        getRowId={(l) => l.id}
        searchText={(l) => `${l.id} ${l.admin} ${l.action} ${l.module} ${l.description}`}
        searchPlaceholder="Search activity, admin, module…"
        filters={filters}
        initialSort={{ key: "at", dir: "desc" }}
        pageSize={10}
        onRowClick={(l) => setOpenId(l.id)}
        activeRowId={openId}
        exportFileName="cropnest-audit-logs.csv"
        exportRows={(list) =>
          list.map((l) => ({
            "Activity ID": l.id,
            "Admin user": l.admin,
            Action: l.action,
            Module: l.module,
            "Date and time": l.at,
            Description: l.description,
            IP: l.ip,
          }))
        }
        rowActions={(l) => [
          { label: "View activity details", icon: <Eye />, onSelect: () => setOpenId(l.id) },
        ]}
      />

      <Drawer
        open={selected !== null}
        onClose={() => setOpenId(null)}
        eyebrow="Audit activity"
        title={selected ? selected.action : ""}
        description={selected ? `${selected.id} · ${formatDateTime(selected.at)}` : undefined}
      >
        {selected ? (
          <div className="space-y-4">
            <SectionCard
              title="Activity details"
              description="Full record of the administrative action"
            >
              <DefinitionGrid
                items={[
                  { label: "Activity ID", value: selected.id, mono: true },
                  { label: "Admin user", value: selected.admin },
                  { label: "Action performed", value: selected.action },
                  { label: "Target module", value: selected.module },
                  { label: "Date and time", value: formatDateTime(selected.at) },
                  { label: "Source IP", value: selected.ip, mono: true },
                ]}
              />
            </SectionCard>
            <SectionCard title="Description" description="Narrative stored with the audit entry">
              <p className="text-[13px] leading-relaxed text-foreground">{selected.description}</p>
            </SectionCard>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Audit entries are append-only. Actions taken from this admin console during the
              current demo session — approvals, suspensions, refunds and settings changes — appear
              at the top of the table immediately.
            </p>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
