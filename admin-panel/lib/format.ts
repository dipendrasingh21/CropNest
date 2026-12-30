import { NOW } from "@/lib/data";

const inrFormatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const numFormatter = new Intl.NumberFormat("en-IN");

export function inr(value: number) {
  const sign = value < 0 ? "−" : "";
  return `${sign}₹${inrFormatter.format(Math.abs(Math.round(value)))}`;
}

export function inrCompact(value: number) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "−" : "";
  if (abs >= 1_00_00_000) return `${sign}₹${(abs / 1_00_00_000).toFixed(2)}Cr`;
  if (abs >= 1_00_000) return `${sign}₹${(abs / 1_00_000).toFixed(1)}L`;
  if (abs >= 10_000) return `${sign}₹${(abs / 1_000).toFixed(1)}K`;
  return `${sign}₹${inrFormatter.format(Math.round(abs))}`;
}

export function num(value: number) {
  return numFormatter.format(Math.round(value));
}

export function decimal(value: number, digits = 1) {
  return value.toFixed(digits);
}

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// The console displays Indian Standard Time everywhere; IST has no DST so a fixed offset stays exact.
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function asDate(value: string | Date) {
  if (value instanceof Date) return value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d, 10, 0, 0) - IST_OFFSET_MS);
  }
  return new Date(value);
}

function istParts(d: Date) {
  const shifted = new Date(d.getTime() + IST_OFFSET_MS);
  return {
    day: shifted.getUTCDate(),
    month: shifted.getUTCMonth(),
    year: shifted.getUTCFullYear(),
    hours: shifted.getUTCHours(),
    minutes: shifted.getUTCMinutes(),
  };
}

export function formatDate(value: string | Date) {
  const { day, month, year } = istParts(asDate(value));
  return `${day} ${MONTHS_SHORT[month]} ${year}`;
}

export function formatDateTime(value: string | Date) {
  const { day, month, year, hours, minutes } = istParts(asDate(value));
  const suffix = hours >= 12 ? "pm" : "am";
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${day} ${MONTHS_SHORT[month]} ${year}, ${h12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function timeAgo(value: string | Date) {
  const d = asDate(value);
  const diffMs = NOW.getTime() - d.getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 30) return `${days}d ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.round(months / 12)}y ago`;
}

export function initials(name: string) {
  const parts = name
    .replace(/[^A-Za-z ]/g, " ")
    .split(" ")
    .filter(Boolean);
  if (parts.length === 0) return "CN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function compactNumber(value: number) {
  if (value >= 1_00_00_000) return `${(value / 1_00_00_000).toFixed(1)}Cr`;
  if (value >= 1_00_000) return `${(value / 1_00_000).toFixed(1)}L`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

export function signedPct(value: number) {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}
