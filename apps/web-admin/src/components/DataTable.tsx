import React from 'react';

export interface DataTableColumn<TColumn extends string, TItem> {
  key: TColumn;
  title: React.ReactNode;
  render?: (item: TItem, index: number) => React.ReactNode;
  width?: number | string;
  sticky?: boolean;
}

export interface DataTableProps<TColumn extends string, TItem> {
  columns: DataTableColumn<TColumn, TItem>[];
  items: TItem[];
  rowKey: (item: TItem, index: number) => string | number;
  loading?: boolean;
  emptyTitle?: string;
  emptySubtitle?: string;
  onRowClick?: (item: TItem, index: number) => void;
  selectable?: boolean;
  className?: string;
}

function DataTableInner<TColumn extends string, TItem>(
  props: DataTableProps<TColumn, TItem>,
  ref: React.ForwardedRef<HTMLDivElement>
) {
  const {
    columns,
    items,
    rowKey,
    loading = false,
    emptyTitle = 'No data',
    emptySubtitle = 'There are no records to display.',
    onRowClick,
    className = '',
  } = props;

  const hasStickyFirst = columns.some((c) => c.sticky);
  const skeletonCount = 5;

  return (
    <div ref={ref} className={`data-table-wrap ${hasStickyFirst ? 'data-table-sticky-first' : ''} ${className}`.trim()}>
      <table>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={String(col.key)}
                style={{ width: col.width }}
              >
                {col.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading &&
            Array.from({ length: skeletonCount }).map((_, i) => (
              <tr key={`sk-${i}`}>
                {columns.map((col, ci) => (
                  <td key={`sk-${i}-${String(col.key)}`}>
                    <div
                      className="skeleton skeleton-h20"
                      style={{
                        width: ci === 0 ? '70%' : ci === columns.length - 1 ? '40%' : '60%',
                      }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          {!loading && items.length === 0 && (
            <tr>
              <td colSpan={columns.length}>
                <div
                  style={{
                    padding: '48px 16px',
                    display: 'grid',
                    placeItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: '50%',
                      background: 'var(--primary-soft)',
                      color: 'var(--primary)',
                      display: 'grid',
                      placeItems: 'center',
                      marginBottom: 12,
                      fontSize: '1.25rem',
                    }}
                  >
                    ∅
                  </div>
                  <h4 style={{ margin: '0 0 6px', fontWeight: 700 }}>{emptyTitle}</h4>
                  <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem' }}>
                    {emptySubtitle}
                  </p>
                </div>
              </td>
            </tr>
          )}
          {!loading &&
            items.map((item, index) => (
              <tr
                key={rowKey(item, index)}
                onClick={onRowClick ? () => onRowClick(item, index) : undefined}
                style={onRowClick ? { cursor: 'pointer' } : undefined}
              >
                {columns.map((col) => {
                  const rawValue = (item as Record<string, unknown>)[String(col.key)];
                  const content = col.render
                    ? col.render(item, index)
                    : (rawValue as React.ReactNode);
                  return (
                    <td key={String(col.key)} style={{ width: col.width }}>
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

export const DataTable = React.forwardRef(DataTableInner) as <
  TColumn extends string,
  TItem
>(
  props: DataTableProps<TColumn, TItem> & {
    ref?: React.ForwardedRef<HTMLDivElement>;
  }
) => ReturnType<typeof DataTableInner>;

export default DataTable;
