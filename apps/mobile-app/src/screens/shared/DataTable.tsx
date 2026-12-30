import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Inbox,
  Search,
} from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { Button, EmptyState, SelectInput, TextInput } from "../../components/ui";
import { cn } from "../../lib/cn";
import { downloadCsv } from "../../lib/csv";

export interface DataColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  csv?: (row: T) => string | number;
  className?: string;
  primary?: boolean;
}

export interface DataFilter<T> {
  key: string;
  label: string;
  options: Array<{ value: string; label: string }>;
  getValue: (row: T) => string;
}

interface DataTableProps<T> {
  rows: T[];
  columns: DataColumn<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  filters?: DataFilter<T>[];
  pageSize?: number;
  exportName?: string;
  empty?: { title: string; body: string; action?: ReactNode };
  toolbar?: ReactNode;
  initialSort?: { key: string; dir: "asc" | "desc" };
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  onRowClick,
  searchText,
  searchPlaceholder = "Search…",
  filters = [],
  pageSize = 6,
  exportName,
  empty,
  toolbar,
  initialSort,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState(initialSort ?? null);

  const showSearch = Boolean(searchText);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesQuery = !needle || !searchText || searchText(row).toLowerCase().includes(needle);
      const matchesFilters = filters.every((filter) => {
        const selected = filterValues[filter.key] ?? "all";
        return selected === "all" || filter.getValue(row) === selected;
      });
      return matchesQuery && matchesFilters;
    });
  }, [rows, query, searchText, filters, filterValues]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const column = columns.find((item) => item.key === sort.key);
    if (!column) return filtered;
    const getValue =
      column.sortValue ??
      ((row: T) => {
        const value = (row as Record<string, unknown>)[column.key];
        return typeof value === "number" ? value : String(value ?? "");
      });
    return [...filtered].sort((a, b) => {
      const left = getValue(a);
      const right = getValue(b);
      let result = 0;
      if (typeof left === "number" && typeof right === "number") result = left - right;
      else result = String(left).localeCompare(String(right));
      return sort.dir === "asc" ? result : -result;
    });
  }, [filtered, sort, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: string) => {
    setSort((current) => {
      if (!current || current.key !== key) return { key, dir: "asc" };
      return { key, dir: current.dir === "asc" ? "desc" : "asc" };
    });
  };

  const handleExport = () => {
    if (!exportName) return;
    downloadCsv(
      exportName,
      sorted.map((row) => {
        const record: Record<string, string | number> = {};
        for (const column of columns) {
          if (column.csv) record[column.header] = column.csv(row);
          else if (column.sortValue) record[column.header] = column.sortValue(row);
          else {
            const value = (row as Record<string, unknown>)[column.key];
            record[column.header] = typeof value === "number" ? value : String(value ?? "");
          }
        }
        return record;
      }),
    );
  };

  const hasFilters = showSearch || filters.length > 0 || Boolean(toolbar) || Boolean(exportName);

  return (
    <div className="flex flex-col gap-3">
      {hasFilters ? (
        <div className="flex flex-wrap items-center gap-2">
          {showSearch ? (
            <div className="relative min-w-[200px] flex-1">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <TextInput
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-11 pl-10"
              />
            </div>
          ) : null}
          {filters.map((filter) => (
            <SelectInput
              key={filter.key}
              aria-label={`Filter by ${filter.label}`}
              className="h-11 w-auto min-w-[132px] py-0"
              value={filterValues[filter.key] ?? "all"}
              onChange={(event) => {
                setFilterValues((current) => ({ ...current, [filter.key]: event.target.value }));
                setPage(1);
              }}
            >
              <option value="all">All {filter.label}</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectInput>
          ))}
          {exportName ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              disabled={sorted.length === 0}
            >
              <Download className="h-4 w-4" /> Export CSV
            </Button>
          ) : null}
          {toolbar}
        </div>
      ) : null}

      {sorted.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title={empty?.title ?? "Nothing here yet"}
          body={empty?.body ?? "Records you add will appear here."}
          action={
            empty?.action ??
            (rows.length > 0 ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setFilterValues({});
                }}
              >
                Clear filters
              </Button>
            ) : undefined)
          }
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-card border border-line/70 bg-surface shadow-card md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line/70 bg-surface2/60">
                    {columns.map((column) => {
                      const active = sort?.key === column.key;
                      const SortIcon = !active
                        ? ArrowUpDown
                        : sort?.dir === "asc"
                          ? ArrowUp
                          : ArrowDown;
                      return (
                        <th
                          key={column.key}
                          scope="col"
                          className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-muted"
                        >
                          {column.sortValue ? (
                            <button
                              type="button"
                              onClick={() => toggleSort(column.key)}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                                active && "text-ink",
                              )}
                              aria-label={`Sort by ${column.header}`}
                            >
                              {column.header}
                              <SortIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ) : (
                            column.header
                          )}
                        </th>
                      );
                    })}
                    {onRowClick ? (
                      <th className="w-10 px-4 py-3">
                        <span className="sr-only">Open</span>
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {paged.map((row) => (
                    <tr
                      key={rowKey(row)}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      onKeyDown={
                        onRowClick
                          ? (event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                onRowClick(row);
                              }
                            }
                          : undefined
                      }
                      tabIndex={onRowClick ? 0 : undefined}
                      role={onRowClick ? "link" : undefined}
                      className={cn(
                        "border-b border-line/50 last:border-b-0",
                        onRowClick &&
                          "cursor-pointer transition hover:bg-mint/40 focus-visible:bg-mint/50 focus-visible:outline-none",
                      )}
                    >
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className={cn(
                            "px-4 py-3 align-middle text-[13px] text-ink",
                            column.className,
                          )}
                        >
                          {column.render(row)}
                        </td>
                      ))}
                      {onRowClick ? (
                        <td className="px-4 py-3 text-right">
                          <ChevronRight className="ml-auto h-4 w-4 text-muted" aria-hidden="true" />
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="flex flex-col gap-2.5 md:hidden">
            {paged.map((row) => {
              const [primary, ...rest] = columns;
              return (
                <button
                  key={rowKey(row)}
                  type="button"
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "rounded-card border border-line/70 bg-surface p-4 text-left shadow-card transition",
                    onRowClick && "active:scale-[0.99]",
                  )}
                >
                  <div className="text-[13.5px] font-semibold">{primary.render(row)}</div>
                  <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
                    {rest.map((column) => (
                      <div key={column.key} className="min-w-0">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                          {column.header}
                        </div>
                        <div className="mt-0.5 text-[12.5px] text-ink">{column.render(row)}</div>
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {totalPages > 1 ? (
            <div className="flex items-center justify-between gap-3 text-[12px] font-medium text-muted">
              <span className="tnum">
                Showing {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, sorted.length)} of {sorted.length}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="tnum px-2 text-[12px] font-semibold text-ink">
                  {safePage} / {totalPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
