interface PaginationControlsProps {
  page: number;
  totalPages: number;
  disabled?: boolean;
  onPageChange: (page: number) => void;
}

type PaginationItem = number | "start-ellipsis" | "end-ellipsis";

function getPaginationItems(page: number, totalPages: number): PaginationItem[] {
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  const items: PaginationItem[] = [];

  if (start > 1) {
    items.push(1);
    if (start > 2) items.push("start-ellipsis");
  }
  for (let current = start; current <= end; current += 1) {
    items.push(current);
  }
  if (end < totalPages) {
    if (end < totalPages - 1) items.push("end-ellipsis");
    items.push(totalPages);
  }

  return items;
}

export function PaginationControls({
  page,
  totalPages,
  disabled = false,
  onPageChange,
}: PaginationControlsProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="pagination-btns" aria-label="Pagination">
      <button
        type="button"
        className="page-btn"
        onClick={() => onPageChange(page - 1)}
        disabled={disabled || page <= 1}
      >
        Previous
      </button>
      {getPaginationItems(page, totalPages).map((item) =>
        typeof item === "number" ? (
          <button
            key={item}
            type="button"
            className={`page-btn ${page === item ? "active" : ""}`}
            aria-label={`Go to page ${item}`}
            aria-current={page === item ? "page" : undefined}
            onClick={() => onPageChange(item)}
            disabled={disabled || page === item}
          >
            {item}
          </button>
        ) : (
          <span key={item} className="page-btn" aria-hidden="true">
            …
          </span>
        ),
      )}
      <button
        type="button"
        className="page-btn"
        onClick={() => onPageChange(page + 1)}
        disabled={disabled || page >= totalPages}
      >
        Next
      </button>
    </div>
  );
}
