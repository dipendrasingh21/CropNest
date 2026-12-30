"use client";

import {
  BookOpen,
  ChevronDown,
  Clock,
  LifeBuoy,
  Mail,
  Phone,
  Send,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Field, SelectInput, TextArea, TextInput } from "@/components/kit/form";
import { PageHeader } from "@/components/kit/page-header";
import { Card, CardHeader, StatusBadge } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { Button } from "@/components/ui/button";
import { ADMIN_USER } from "@/lib/data";
import { formatDateTime } from "@/lib/format";

const FAQS = [
  {
    q: "How does the verification queue decide the order of applications?",
    a: "Applications are listed newest first within each stream. Cases waiting more than three days are flagged as an SLA breach so the trust desk can prioritise them.",
  },
  {
    q: "What happens when a farmer KYC is rejected?",
    a: "The farmer is notified with the reason you record, the account is restricted from listing produce, and the record shows Rejected until fresh documents are submitted.",
  },
  {
    q: "How are storage bookings fulfilled?",
    a: "A booking moves Pending → Confirmed (capacity reserved) → Active (stock in chamber) → Completed (stock released). Cancel a booking at any point before completion to release capacity.",
  },
  {
    q: "When is a farmer payout released?",
    a: "Settlement is released after the buyer confirms delivery at the weighbridge. Platform commission is deducted at the configured rate before the payout is posted.",
  },
  {
    q: "How do I escalate a dispute?",
    a: "Open the case file from the dispute desk and choose Escalate, or post an update with the status set to Escalated. Both parties see every admin remark in the thread.",
  },
  {
    q: "Can I restore an account I suspended by mistake?",
    a: "Yes. Open the profile from the directory or search, then choose Reactivate. The action is recorded in the audit log with your name and timestamp.",
  },
  {
    q: "Is the data in this console live?",
    a: "No. Every figure, record and market price in this console is a clearly labelled demonstration dataset created for UI and UX review.",
  },
];

const QUICK_LINKS = [
  {
    label: "Review verification queue",
    href: "/verification",
    icon: ShieldCheck,
    description: "Approve or reject pending KYC and facility audits.",
  },
  {
    label: "Open dispute desk",
    href: "/disputes",
    icon: LifeBuoy,
    description: "Investigate cases and post structured updates.",
  },
  {
    label: "Export a report",
    href: "/analytics",
    icon: BookOpen,
    description: "Ten reporting workspaces with CSV export.",
  },
  {
    label: "Check a consignment",
    href: "/transport",
    icon: Ticket,
    description: "Route progress, delays and delivery confirmation.",
  },
];

type TicketRow = {
  id: string;
  subject: string;
  category: string;
  priority: string;
  createdAt: string;
  status: string;
};

export default function HelpPage() {
  const { toast } = useAdmin();
  const [tickets, setTickets] = useState<TicketRow[]>([
    {
      id: "TKT-1038",
      subject: "Bulk export for October settlements",
      category: "Payments",
      priority: "Normal",
      createdAt: "2026-12-22T11:20:00+05:30",
      status: "Resolved",
    },
  ]);
  const [values, setValues] = useState({
    name: ADMIN_USER.name,
    email: ADMIN_USER.email,
    category: "Verification",
    priority: "Normal",
    subject: "",
    description: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const update = (key: keyof typeof values, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (values.name.trim().length < 2) next.name = "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim()))
      next.email = "Enter a valid email address.";
    if (values.subject.trim().length < 5)
      next.subject = "Add a short subject (at least 5 characters).";
    if (values.description.trim().length < 20)
      next.description = "Describe the issue in at least 20 characters.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    const id = `TKT-${1039 + tickets.length}`;
    setTickets((prev) => [
      {
        id,
        subject: values.subject.trim(),
        category: values.category,
        priority: values.priority,
        createdAt: new Date().toISOString(),
        status: "Open",
      },
      ...prev,
    ]);
    toast(`Support ticket ${id} created`, {
      description: "The operations desk replies within one working day.",
    });
    setValues((prev) => ({ ...prev, subject: "", description: "" }));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Help & support"
        description="Runbooks, FAQs and a direct line to the CropNest operations desk for anything the console cannot answer."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader
              title="Frequently asked questions"
              description="How the core admin workflows behave"
            />
            <div className="px-5 pb-2 sm:px-6">
              {FAQS.map((faq) => (
                <details key={faq.q} className="group border-b border-border py-3.5 last:border-0">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[13px] font-medium text-foreground [&::-webkit-details-marker]:hidden">
                    {faq.q}
                    <ChevronDown
                      className="size-4 shrink-0 text-muted-foreground transition group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-2 pr-6 text-[13px] leading-relaxed text-muted-foreground">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Raise a support ticket"
              description="Tickets are tracked below with live status — no email needed."
            />
            <form
              onSubmit={submit}
              noValidate
              className="grid grid-cols-1 gap-4 px-5 pb-5 sm:grid-cols-6 sm:px-6"
            >
              <Field
                label="Your name"
                htmlFor="ticket-name"
                required
                error={errors.name}
                className="sm:col-span-3"
              >
                <TextInput
                  id="ticket-name"
                  value={values.name}
                  onChange={(e) => update("name", e.target.value)}
                  aria-invalid={Boolean(errors.name)}
                />
              </Field>
              <Field
                label="Email"
                htmlFor="ticket-email"
                required
                error={errors.email}
                className="sm:col-span-3"
              >
                <TextInput
                  id="ticket-email"
                  type="email"
                  value={values.email}
                  onChange={(e) => update("email", e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                />
              </Field>
              <Field label="Category" htmlFor="ticket-category" className="sm:col-span-3">
                <SelectInput
                  id="ticket-category"
                  value={values.category}
                  onChange={(e) => update("category", e.target.value)}
                >
                  {[
                    "Verification",
                    "Network & onboarding",
                    "Storage",
                    "Orders & transport",
                    "Payments",
                    "Other",
                  ].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Priority" htmlFor="ticket-priority" className="sm:col-span-3">
                <SelectInput
                  id="ticket-priority"
                  value={values.priority}
                  onChange={(e) => update("priority", e.target.value)}
                >
                  {["Low", "Normal", "High", "Urgent"].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field
                label="Subject"
                htmlFor="ticket-subject"
                required
                error={errors.subject}
                className="sm:col-span-6"
              >
                <TextInput
                  id="ticket-subject"
                  value={values.subject}
                  onChange={(e) => update("subject", e.target.value)}
                  placeholder="e.g. Facility audit pending for 5 days"
                  aria-invalid={Boolean(errors.subject)}
                />
              </Field>
              <Field
                label="Describe the issue"
                htmlFor="ticket-description"
                required
                error={errors.description}
                className="sm:col-span-6"
              >
                <TextArea
                  id="ticket-description"
                  value={values.description}
                  onChange={(e) => update("description", e.target.value)}
                  placeholder="Include record IDs (e.g. CN-FR-1021), what you expected and what happened."
                  aria-invalid={Boolean(errors.description)}
                  rows={4}
                />
              </Field>
              <div className="flex justify-end sm:col-span-6">
                <Button type="submit" size="lg">
                  <Send className="size-4" />
                  Create ticket
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <CardHeader
              title="Recent tickets"
              description="Tickets raised from this admin account"
            />
            <ul className="divide-y divide-border px-5 pb-5 sm:px-6">
              {tickets.map((t) => (
                <li
                  key={t.id}
                  className="flex flex-wrap items-center gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-foreground">
                      <span className="font-mono text-xs text-muted-foreground">{t.id}</span> ·{" "}
                      {t.subject}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {t.category} · {t.priority} priority · raised {formatDateTime(t.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={t.status} />
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Support channels" description="Operations desk for the admin team" />
            <ul className="space-y-3 px-5 pb-5 sm:px-6">
              {[
                { icon: Mail, label: "managers@cropnest.in", hint: "Replies within 1 working day" },
                { icon: Phone, label: "+91 80 4712 8800", hint: "Mon–Sat, 9:00 am – 8:00 pm IST" },
                {
                  icon: Clock,
                  label: "Critical incident line",
                  hint: "24×7 for payment or data outages",
                },
              ].map((c) => (
                <li key={c.label} className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand-ink">
                    <c.icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium text-foreground">{c.label}</span>
                    <span className="block text-xs text-muted-foreground">{c.hint}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Quick links" description="Jump to the most used workspaces" />
            <ul className="px-5 pb-5 sm:px-6">
              {QUICK_LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="group flex items-start gap-3 border-b border-border/70 py-3 last:border-0"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground transition group-hover:bg-brand-soft group-hover:text-brand-ink">
                      <l.icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-foreground group-hover:text-brand-ink">
                        {l.label}
                      </span>
                      <span className="block text-xs leading-relaxed text-muted-foreground">
                        {l.description}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
