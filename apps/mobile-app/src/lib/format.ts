import type { CropKey, Grade } from "../types";

const numberFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function formatINR(value: number): string {
  return `₹${numberFormat.format(Math.round(value))}`;
}

export function compactINR(value: number): string {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)} Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)} L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}k`;
  return formatINR(value);
}

export function formatQty(qtl: number): string {
  return `${numberFormat.format(Math.round(qtl))} qtl`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function addDays(iso: string, days: number): string {
  const date = new Date(iso);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function cropImage(crop: CropKey): string {
  return `/images/crops/${crop}.png`;
}

export const gradeTone: Record<Grade, "success" | "info" | "warning" | "danger"> = {
  "A+": "success",
  A: "info",
  B: "warning",
  C: "danger",
};
