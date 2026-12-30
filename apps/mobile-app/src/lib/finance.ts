import type { BadgeTone } from "../components/ui";
import type { Invoice, Payment, Requirement } from "../types";

export function invoiceSubtotal(invoice: Invoice): number {
  return invoice.lines.reduce((sum, line) => sum + line.qty * line.rate, 0);
}

export function invoiceTax(invoice: Invoice): number {
  return Math.round((invoiceSubtotal(invoice) * invoice.taxPct) / 100);
}

export function invoiceTotal(invoice: Invoice): number {
  return invoiceSubtotal(invoice) + invoiceTax(invoice);
}

export const invoiceStatusTone: Record<Invoice["status"], BadgeTone> = {
  paid: "success",
  pending: "warning",
  overdue: "danger",
  draft: "neutral",
};

export const paymentStatusTone: Record<Payment["status"], BadgeTone> = {
  paid: "success",
  pending: "warning",
  processing: "info",
  failed: "danger",
};

export const requirementStatusTone: Record<Requirement["status"], BadgeTone> = {
  open: "success",
  in_negotiation: "warning",
  fulfilled: "info",
  closed: "neutral",
};

export const requirementStatusLabel: Record<Requirement["status"], string> = {
  open: "Open",
  in_negotiation: "In negotiation",
  fulfilled: "Fulfilled",
  closed: "Closed",
};
