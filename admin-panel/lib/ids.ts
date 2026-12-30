export function nextId(prefix: string, rows: Array<{ id: string }>) {
  const max = rows.reduce(
    (highest, row) => Math.max(highest, Number(row.id.replace(/\D/g, "")) || 0),
    0,
  );
  return `${prefix}${max + 1}`;
}
