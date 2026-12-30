"use client";

import { ArrowDown, ArrowUp, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { ExportButton } from "@/components/kit/export-button";
import { EmptyState, Pagination } from "@/components/kit/primitives";
import { RowMenu, type RowMenuItem } from "@/components/kit/row-menu";
import { type CsvRow } from "@/lib/csv";
import { cn } from "@/lib/utils";

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
  align?: "left" | "right";
};

export type TableFilter<T> = {
  id: string;
  label: string;
  accessor: (row: T) => string;
  options?: string[];
};

type DataTableProps<T> = {
  rows: T[];
  columns: Column<T>[];
  getRowId: (row: T) => string;
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  filters?: TableFilter<T>[];
  initialSort?: { key: string; dir: "asc" | "desc" };
  pageSize?: number;
  onRowClick?: (row: T) => void;
  rowActions?: (row: T) => RowMenuItem[];
  toolbarExtra?: ReactNode;
  exportRows?: (rows: T[]) => CsvRow[];
  exportFileName?: string;
  emptyState?: ReactNode;
  minWidthClass?: string;
  activeRowId?: string | null;
  initialFilters?: Record<string, string>;
};

export function DataTable<T>({
  rows,
  columns,
  getRowId,
  searchText,
  searchPlaceholder = "Search…",
  filters = [],
  initialSort,
  pageSize = 8,
  onRowClick,
  rowActions,
  toolbarExtra,
  exportRows,
  exportFileName = "cropnest-export.csv",
  emptyState,
  minWidthClass = "min-w-[780px]",
  activeRowId,
  initialFilters,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [filterValues, setFilterValues] = useState<Record<string, string>>(initialFilters ?? {});
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(
    initialSort ?? null,
  );
  const [page, setPage] = useState(1);

  const filterSignature = JSON.stringify(filterValues);

  useEffect(() => {
    setPage(1);
  }, [query, filterSignature, sort]);

  const resolvedFilters = filters.map((filter) => ({
    ...filter,
    options:
      filter.options ??
      Array.from(new Set(rows.map((row) => filter.accessor(row)).filter(Boolean))).sort(),
  }));

  const activeFilterCount = Object.values(filterValues).filter((v) => v && v !== "all").length;

  let processed = rows;
  const trimmed = query.trim().toLowerCase();
  if (trimmed && searchText) {
    processed = processed.filter((row) => searchText(row).toLowerCase().includes(trimmed));
  }
  for (const filter of resolvedFilters) {
    const value = filterValues[filter.id];
    if (value && value !== "all") {
      processed = processed.filter((row) => filter.accessor(row) === value);
    }
  }
  if (sort) {
    const column = columns.find((c) => c.key === sort.key);
    if (column?.sortValue) {
      const getter = column.sortValue;
      processed = processed.slice().sort((a, b) => {
        const av = getter(a);
        const bv = getter(b);
        const result =
          typeof av === "number" && typeof bv === "number"
            ? av - bv
            : String(av).localeCompare(String(bv), "en", { numeric: true });
        return sort.dir === "asc" ? result : -result;
      });
    }
  }

  const total = processed.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, pageCount);
  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(total, safePage * pageSize);
  const pageRows = processed.slice(from - 1, to);

  const toggleSort = (key: string) => {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: "asc" };
      if (prev.dir === "asc") return { key, dir: "desc" };
      return null;
    });
  };

  const csvRows = exportRows ? exportRows(processed) : [];

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
      <div className="flex flex-col gap-3 px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            {searchText ? (
              <div className="relative w-full sm:max-w-xs">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="h-9 w-full rounded-lg border border-input bg-card pr-8 pl-9 text-[13px] text-foreground transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-muted-foreground/80 hover:border-brand/40 focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand/20"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                ) : null}
              </div>
            ) : null}
            {resolvedFilters.map((filter) => (
              <div key={filter.id} className="relative">
                <label htmlFor={`filter-${filter.id}`} className="sr-only">
                  Filter by {filter.label}
                </label>
                <select
                  id={`filter-${filter.id}`}
                  value={filterValues[filter.id] ?? "all"}
                  onChange={(e) =>
                    setFilterValues((prev) => ({ ...prev, [filter.id]: e.target.value }))
                  }
                  className={cn(
                    "h-9 w-full appearance-none rounded-lg border bg-card pr-8 pl-3 text-[13px] transition focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand/20 sm:w-auto",
                    filterValues[filter.id] && filterValues[filter.id] !== "all"
                      ? "border-brand/50 text-foreground"
                      : "border-input text-muted-foreground",
                  )}
                >
                  <option value="all">All {filter.label.toLowerCase()}</option>
                  {filter.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
            ))}
            {activeFilterCount > 0 ? (
              <button
                type="button"
                onClick={() => setFilterValues({})}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground"
              >
                <X className="size-3.5" />
                Clear filters
              </button>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            {activeFilterCount > 0 || trimmed ? (
              <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:inline-flex">
                <SlidersHorizontal className="size-3.5" />
                <span className="num">{total}</span> matching
              </span>
            ) : null}
            {exportRows ? (
              <ExportButton
                filename={exportFileName}
                rows={csvRows}
                toastTitle="CSV export ready"
                toastDescription={`${csvRows.length} rows exported to ${exportFileName}.`}
              />
            ) : null}
            {toolbarExtra}
          </div>
        </div>
      </div>

      <div className="scroll-slim scroll-fade-x relative overflow-x-auto">
        <table className={cn("w-full border-collapse text-left", minWidthClass)}>
          <thead>
            <tr className="border-y border-border bg-subtle">
              {columns.map((col) => {
                const isSorted = sort?.key === col.key;
                const sortable = Boolean(col.sortValue);
                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={
                      isSorted ? (sort?.dir === "asc" ? "ascending" : "descending") : undefined
                    }
                    className={cn(
                      "px-4 py-2.5 text-[11px] font-semibold tracking-[0.06em] whitespace-nowrap text-muted-foreground uppercase first:pl-5 last:pr-5",
                      col.align === "right" && "text-right",
                    )}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className={cn(
                          "inline-flex items-center gap-1 tracking-[0.06em] uppercase transition hover:text-foreground",
                          col.align === "right" && "flex-row-reverse",
                          isSorted && "text-foreground",
                        )}
                      >
                        {col.header}
                        {isSorted ? (
                          sort?.dir === "asc" ? (
                            <ArrowUp className="size-3" />
                          ) : (
                            <ArrowDown className="size-3" />
                          )
                        ) : (
                          <span className="text-[9px] opacity-40" aria-hidden="true">
                            ↕
                          </span>
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
              {rowActions ? (
                <th scope="col" className="w-12 px-4 py-2.5 pr-5 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (rowActions ? 1 : 0)}>
                  {emptyState ?? (
                    <EmptyState
                      title="No records match"
                      description="Try a different search term or clear the filters to see all records."
                    />
                  )}
                </td>
              </tr>
            ) : (
              pageRows.map((row) => {
                const id = getRowId(row);
                const actions = rowActions ? rowActions(row) : undefined;
                return (
                  <tr
                    key={id}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      "border-b border-border/80 transition-colors duration-200 last:border-0",
                      onRowClick && "cursor-pointer hover:bg-row-hover",
                      activeRowId === id && "bg-brand-tint hover:bg-brand-tint",
                    )}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          "px-4 py-3 align-middle text-[13px] text-foreground first:pl-5 last:pr-5",
                          col.align === "right" && "text-right",
                          col.className,
                        )}
                      >
                        {col.cell(row)}
                      </td>
                    ))}
                    {actions ? (
                      <td className="px-4 py-3 pr-5 text-right align-middle">
                        <RowMenu items={actions} />
                      </td>
                    ) : null}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={safePage}
        pageCount={pageCount}
        total={total}
        from={from}
        to={to}
        onPageChange={setPage}
      />
    </div>
  );
}
