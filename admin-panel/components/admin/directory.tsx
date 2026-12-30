"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { DataTable, type Column, type TableFilter } from "@/components/kit/data-table";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import { EmptyState } from "@/components/kit/primitives";
import { RecordFormModal, type FormField } from "@/components/admin/record-form";
import type { RowMenuItem } from "@/components/kit/row-menu";
import { Button } from "@/components/ui/button";
import type { CsvRow } from "@/lib/csv";
import { cn } from "@/lib/utils";

export type SummaryItem = {
  label: string;
  value: string;
  hint?: string;
  tone?: "brand" | "warning" | "danger" | "info" | "neutral";
};

const SUMMARY_TONE: Record<string, string> = {
  brand: "text-brand-ink",
  warning: "text-warning-ink",
  danger: "text-danger-ink",
  info: "text-info-ink",
  neutral: "text-foreground",
};

export function SummaryStrip({ items }: { items: SummaryItem[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border border-border bg-card px-4 py-3.5 shadow-card"
        >
          <dt className="text-xs font-medium text-muted-foreground">{item.label}</dt>
          <dd
            className={cn(
              "num mt-1 text-xl leading-none font-semibold tracking-[-0.02em]",
              SUMMARY_TONE[item.tone ?? "neutral"],
            )}
          >
            {item.value}
          </dd>
          {item.hint ? (
            <dd className="mt-1.5 text-[11px] text-muted-foreground">{item.hint}</dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

type RowHelpers = { view: () => void; edit: () => void };

type DirectoryPageProps<T> = {
  title: string;
  description: string;
  eyebrowCrumb?: string;
  summary?: SummaryItem[];
  note?: ReactNode;
  rows: T[];
  columns: Column<T>[];
  getRowId: (row: T) => string;
  searchText: (row: T) => string;
  searchPlaceholder?: string;
  filters?: TableFilter<T>[];
  initialSort?: { key: string; dir: "asc" | "desc" };
  pageSize?: number;
  exportFileName: string;
  exportRow: (row: T) => CsvRow;
  rowActions: (row: T, helpers: RowHelpers) => RowMenuItem[];
  detailHref?: (row: T) => string;
  addLabel?: string;
  add?: {
    title: string;
    description?: string;
    fields: FormField[];
    submitLabel?: string;
    onSubmit: (values: Record<string, string>) => string | undefined;
  };
  edit?: {
    title: (row: T) => string;
    description?: string;
    fields: FormField[];
    initialValues: (row: T) => Record<string, string>;
    onSubmit: (row: T, values: Record<string, string>) => string | undefined;
  };
  headerActions?: ReactNode;
  emptyDescription?: string;
};

export function DirectoryPage<T>({
  title,
  description,
  summary,
  note,
  rows,
  columns,
  getRowId,
  searchText,
  searchPlaceholder,
  filters,
  initialSort,
  pageSize = 9,
  exportFileName,
  exportRow,
  rowActions,
  detailHref,
  addLabel = "Add record",
  add,
  edit,
  headerActions,
  emptyDescription,
}: DirectoryPageProps<T>) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [editRow, setEditRow] = useState<T | null>(null);

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        meta={<DemoDataBadge />}
        description={description}
        actions={
          <>
            {headerActions}
            {add ? (
              <Button size="lg" onClick={() => setAddOpen(true)}>
                <Plus className="size-4" />
                {addLabel}
              </Button>
            ) : null}
          </>
        }
      />

      {summary ? <SummaryStrip items={summary} /> : null}
      {note}

      <DataTable<T>
        rows={rows}
        columns={columns}
        getRowId={getRowId}
        searchText={searchText}
        searchPlaceholder={searchPlaceholder}
        filters={filters}
        initialSort={initialSort}
        pageSize={pageSize}
        exportRows={(list) => list.map(exportRow)}
        exportFileName={exportFileName}
        onRowClick={detailHref ? (row) => router.push(detailHref(row)) : undefined}
        rowActions={(row) =>
          rowActions(row, {
            view: () => {
              if (detailHref) router.push(detailHref(row));
            },
            edit: () => {
              if (edit) setEditRow(row);
            },
          })
        }
        emptyState={
          <EmptyState
            title="No records found"
            description={
              emptyDescription ?? "Adjust the search term or clear the filters to see all records."
            }
          />
        }
      />

      {add ? (
        <RecordFormModal
          open={addOpen}
          onClose={() => setAddOpen(false)}
          title={add.title}
          description={add.description}
          eyebrow={addLabel}
          fields={add.fields}
          submitLabel={add.submitLabel ?? addLabel}
          onSubmit={add.onSubmit}
        />
      ) : null}

      {edit ? (
        <RecordFormModal
          open={editRow !== null}
          onClose={() => setEditRow(null)}
          title={editRow ? edit.title(editRow) : ""}
          description={edit.description}
          eyebrow="Edit record"
          fields={edit.fields}
          initialValues={editRow ? edit.initialValues(editRow) : undefined}
          submitLabel="Save changes"
          onSubmit={(values) => (editRow ? edit.onSubmit(editRow, values) : undefined)}
        />
      ) : null}
    </div>
  );
}
