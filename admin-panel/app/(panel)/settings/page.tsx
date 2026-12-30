"use client";

import {
  Bell,
  Check,
  Download,
  KeyRound,
  Monitor,
  Moon,
  Save,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  UserCog,
  UserRound,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import { Field, SelectInput, Switch, TextInput } from "@/components/kit/form";
import { Card, CardHeader, InfoNote, Tabs } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { useTheme, type ThemePreference } from "@/components/providers/theme-provider";
import { Button } from "@/components/ui/button";
import { ADMIN_USER, NOW, type Settings } from "@/lib/data";
import { downloadCsv } from "@/lib/csv";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "profile", label: "Admin profile", icon: UserRound },
  { id: "account", label: "Account settings", icon: UserCog },
  { id: "platform", label: "Platform settings", icon: SlidersHorizontal },
  { id: "roles", label: "Roles & permissions", icon: KeyRound },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "system", label: "System configuration", icon: Server },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function SettingsCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Card>
      <CardHeader title={title} description={description} />
      <div className="px-5 pb-5 sm:px-6">{children}</div>
      {footer ? (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-subtle px-5 py-4 sm:px-6">
          {footer}
        </div>
      ) : null}
    </Card>
  );
}

function useDraft<T extends object>(initial: T) {
  const [draft, setDraft] = useState<T>(initial);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  return {
    draft,
    dirty,
    set: (patch: Partial<T>) => setDraft((prev) => ({ ...prev, ...patch })),
    reset: () => setDraft(initial),
    replace: (next: T) => setDraft(next),
  };
}

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

function ProfileSection() {
  const { data, updateSettings } = useAdmin();
  const { draft, dirty, set, reset } = useDraft(data.settings.profile);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = () => {
    const next: Record<string, string> = {};
    if (draft.name.trim().length < 2) next.name = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(draft.email.trim()))
      next.email = "Enter a valid email address.";
    if (draft.phone.replace(/\D/g, "").length < 10) next.phone = "Enter a 10-digit phone number.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    updateSettings(
      "profile",
      {
        name: draft.name.trim(),
        email: draft.email.trim(),
        phone: draft.phone.trim(),
        timezone: draft.timezone,
      },
      "Profile updated",
    );
  };

  return (
    <SettingsCard
      title="Admin profile"
      description="Your identity across the CropNest admin console — shown in audit logs and decision records."
      footer={
        <>
          <Button variant="outline" size="lg" onClick={reset} disabled={!dirty}>
            Cancel
          </Button>
          <Button size="lg" onClick={save} disabled={!dirty}>
            <Save className="size-4" />
            Save profile
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="profile-name" required error={errors.name}>
          <TextInput
            id="profile-name"
            value={draft.name}
            onChange={(e) => set({ name: e.target.value })}
            aria-invalid={Boolean(errors.name)}
          />
        </Field>
        <Field
          label="Role"
          htmlFor="profile-role"
          hint="Role changes are managed by the platform owner."
        >
          <TextInput id="profile-role" value={draft.role} disabled />
        </Field>
        <Field label="Email address" htmlFor="profile-email" required error={errors.email}>
          <TextInput
            id="profile-email"
            type="email"
            value={draft.email}
            onChange={(e) => set({ email: e.target.value })}
            aria-invalid={Boolean(errors.email)}
          />
        </Field>
        <Field label="Phone number" htmlFor="profile-phone" required error={errors.phone}>
          <TextInput
            id="profile-phone"
            type="tel"
            value={draft.phone}
            onChange={(e) => set({ phone: e.target.value })}
            aria-invalid={Boolean(errors.phone)}
          />
        </Field>
        <Field label="Timezone" htmlFor="profile-timezone" className="sm:col-span-2">
          <SelectInput
            id="profile-timezone"
            value={draft.timezone}
            onChange={(e) => set({ timezone: e.target.value })}
          >
            <option value="Asia/Kolkata (GMT +05:30)">Asia/Kolkata (GMT +05:30)</option>
            <option value="Asia/Dubai (GMT +04:00)">Asia/Dubai (GMT +04:00)</option>
            <option value="UTC (GMT +00:00)">UTC (GMT +00:00)</option>
          </SelectInput>
        </Field>
      </div>
    </SettingsCard>
  );
}

/* ------------------------------------------------------------------ */
/* Appearance                                                          */
/* ------------------------------------------------------------------ */

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  description: string;
  icon: typeof Sun;
}[] = [
  {
    value: "light",
    label: "Day",
    description: "Bright surfaces tuned for daylight operations.",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Night",
    description: "Low-glare console for early and late shifts.",
    icon: Moon,
  },
  {
    value: "system",
    label: "System",
    description: "Follow your device appearance automatically.",
    icon: Monitor,
  },
];

function AppearanceCard() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return (
    <SettingsCard
      title="Appearance"
      description="Choose how CropNest looks on this device. Your preference is remembered for future visits."
    >
      <div
        role="radiogroup"
        aria-label="Color theme"
        className="grid grid-cols-1 gap-2.5 xl:grid-cols-3"
      >
        {THEME_OPTIONS.map((option) => {
          const Icon = option.icon;
          const active = theme === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(option.value)}
              className={cn(
                "group flex items-start gap-3 rounded-xl border p-3.5 text-left transition-[border-color,background-color,transform,box-shadow] duration-200 ease-out focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/25",
                active
                  ? "border-brand/60 bg-brand-tint shadow-card"
                  : "border-border bg-card hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-card",
              )}
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105",
                  active
                    ? "bg-card text-brand-ink shadow-card"
                    : "bg-secondary text-muted-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                  {option.label}
                  {option.value === "system" && theme === "system" ? (
                    <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {resolvedTheme === "dark" ? "Night" : "Day"}
                    </span>
                  ) : null}
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                  {option.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </SettingsCard>
  );
}

/* ------------------------------------------------------------------ */
/* Account                                                             */
/* ------------------------------------------------------------------ */

function AccountSection() {
  const { toast } = useAdmin();
  const [lastSignIn, setLastSignIn] = useState(() => formatDateTime(NOW));

  useEffect(() => {
    setLastSignIn(formatDateTime(new Date()));
  }, []);

  const rows = [
    { label: "Admin since", value: "14 Jan 2024" },
    { label: "Last sign-in", value: lastSignIn },
    { label: "Workspace", value: "CropNest Operations · Super Admin" },
    { label: "Data region", value: "Mumbai (ap-south-1)" },
  ];
  return (
    <div className="space-y-4">
      <SettingsCard
        title="Account settings"
        description="Workspace identity and data residency for this admin account"
      >
        <dl className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
          {rows.map((r) => (
            <div key={r.label} className="border-b border-border/70 py-3">
              <dt className="text-xs text-muted-foreground">{r.label}</dt>
              <dd className="mt-0.5 text-[13px] font-medium text-foreground">{r.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              downloadCsv("cropnest-admin-profile.csv", [
                {
                  ...ADMIN_USER,
                  Timezone: "Asia/Kolkata (GMT +05:30)",
                  Workspace: "CropNest Operations",
                  Region: "ap-south-1",
                },
              ]);
              toast("Profile data exported", {
                description: "Your admin account details were downloaded as CSV.",
              });
            }}
          >
            <Download className="size-4" />
            Download my data
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() =>
              toast("Session controls are not connected", {
                tone: "info",
                description: "Signing out other sessions requires the production auth service.",
              })
            }
          >
            Sign out other sessions
          </Button>
        </div>
      </SettingsCard>
      <AppearanceCard />
      <InfoNote tone="neutral">
        This prototype runs on demonstration data and a local admin identity. In production these
        values come from the authenticated admin session.
      </InfoNote>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Platform                                                            */
/* ------------------------------------------------------------------ */

function PlatformSection() {
  const { data, updateSettings } = useAdmin();
  const { draft, dirty, set, reset } = useDraft({
    ...data.settings.platform,
    commissionPct: String(data.settings.platform.commissionPct),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = () => {
    const next: Record<string, string> = {};
    if (draft.name.trim().length < 2) next.name = "Platform name is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(draft.supportEmail.trim()))
      next.supportEmail = "Enter a valid support email.";
    const pct = Number(draft.commissionPct);
    if (Number.isNaN(pct) || pct < 0 || pct > 20)
      next.commissionPct = "Commission must be between 0 and 20%.";
    if (draft.gstin.replace(/\s/g, "").length !== 15)
      next.gstin = "GSTIN must be exactly 15 characters.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    updateSettings(
      "platform",
      {
        name: draft.name.trim(),
        supportEmail: draft.supportEmail.trim(),
        commissionPct: Number(draft.commissionPct),
        gstin: draft.gstin.trim().toUpperCase(),
        autoApproveLots: draft.autoApproveLots,
        maintenanceMode: draft.maintenanceMode,
      },
      "Platform settings saved",
    );
  };

  return (
    <SettingsCard
      title="General platform settings"
      description="Core commercial terms shown to every participant — commission, support contact and platform identity."
      footer={
        <>
          <Button variant="outline" size="lg" onClick={reset} disabled={!dirty}>
            Cancel
          </Button>
          <Button size="lg" onClick={save} disabled={!dirty}>
            <Save className="size-4" />
            Save settings
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Platform name" htmlFor="platform-name" required error={errors.name}>
          <TextInput
            id="platform-name"
            value={draft.name}
            onChange={(e) => set({ name: e.target.value })}
            aria-invalid={Boolean(errors.name)}
          />
        </Field>
        <Field label="Support email" htmlFor="platform-email" required error={errors.supportEmail}>
          <TextInput
            id="platform-email"
            type="email"
            value={draft.supportEmail}
            onChange={(e) => set({ supportEmail: e.target.value })}
            aria-invalid={Boolean(errors.supportEmail)}
          />
        </Field>
        <Field
          label="Platform commission (%)"
          htmlFor="platform-commission"
          required
          error={errors.commissionPct}
          hint="Applied to every settled order value."
        >
          <TextInput
            id="platform-commission"
            type="number"
            value={draft.commissionPct}
            onChange={(e) => set({ commissionPct: e.target.value })}
            aria-invalid={Boolean(errors.commissionPct)}
          />
        </Field>
        <Field label="GSTIN" htmlFor="platform-gstin" required error={errors.gstin}>
          <TextInput
            id="platform-gstin"
            value={draft.gstin}
            onChange={(e) => set({ gstin: e.target.value })}
            aria-invalid={Boolean(errors.gstin)}
          />
        </Field>
      </div>
      <div className="mt-4 divide-y divide-border">
        <Switch
          checked={draft.autoApproveLots}
          onChange={(v) => set({ autoApproveLots: v })}
          label="Auto-approve produce lots"
          description="Skip manual quality verification for farmers with a verified KYC record."
        />
        <Switch
          checked={draft.maintenanceMode}
          onChange={(v) => set({ maintenanceMode: v })}
          label="Maintenance mode"
          description="Show a maintenance notice to non-admin users while the console stays accessible."
        />
      </div>
    </SettingsCard>
  );
}

/* ------------------------------------------------------------------ */
/* Roles & permissions                                                 */
/* ------------------------------------------------------------------ */

function RolesSection() {
  const { data, savePermissions } = useAdmin();
  const [rows, setRows] = useState<Settings["permissions"]>(data.settings.permissions);
  const [error, setError] = useState<string | undefined>();
  const dirty = JSON.stringify(rows) !== JSON.stringify(data.settings.permissions);

  const toggles: { key: "approveKyc" | "payouts" | "disputes" | "exports"; label: string }[] = [
    { key: "approveKyc", label: "Approve KYC" },
    { key: "payouts", label: "Release payouts" },
    { key: "disputes", label: "Resolve disputes" },
    { key: "exports", label: "Export data" },
  ];

  const toggle = (role: string, key: (typeof toggles)[number]["key"]) => {
    setRows((prev) => prev.map((r) => (r.role === role ? { ...r, [key]: !r[key] } : r)));
    setError(undefined);
  };

  const save = () => {
    if (!rows.some((r) => r.role !== "Super Admin" && r.approveKyc)) {
      setError("At least one non-Super-Admin role must be able to approve KYC applications.");
      return;
    }
    savePermissions(rows, "Role permissions updated");
  };

  return (
    <SettingsCard
      title="Role & permission management"
      description="Decide what each admin role can approve, release and export. Super Admin always retains full access."
      footer={
        <>
          <Button
            variant="outline"
            size="lg"
            onClick={() => setRows(data.settings.permissions)}
            disabled={!dirty}
          >
            Cancel
          </Button>
          <Button size="lg" onClick={save} disabled={!dirty}>
            <Save className="size-4" />
            Save permissions
          </Button>
        </>
      }
    >
      <div className="scroll-slim overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-left">
          <thead>
            <tr className="border-y border-border bg-subtle text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
              <th scope="col" className="px-3 py-2.5">
                Role
              </th>
              {toggles.map((t) => (
                <th key={t.key} scope="col" className="px-3 py-2.5 text-center">
                  {t.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isSuper = row.role === "Super Admin";
              return (
                <tr key={row.role} className="border-b border-border/70 last:border-0">
                  <td className="px-3 py-3 text-[13px] font-medium text-foreground">{row.role}</td>
                  {toggles.map((t) => (
                    <td key={t.key} className="px-3 py-3 text-center">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={row[t.key]}
                        aria-label={`${row.role}: ${t.label}`}
                        disabled={isSuper}
                        onClick={() => toggle(row.role, t.key)}
                        className={cn(
                          "inline-flex size-5 items-center justify-center rounded-md border transition focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/25 disabled:cursor-not-allowed",
                          row[t.key]
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-card text-transparent",
                          isSuper && "opacity-60",
                        )}
                      >
                        <Check className="size-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {error ? (
        <p className="mt-3 text-xs font-medium text-danger-ink" role="alert">
          {error}
        </p>
      ) : null}
    </SettingsCard>
  );
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

const NOTIFICATION_ROWS: {
  key: keyof Settings["notifications"];
  label: string;
  description: string;
}[] = [
  {
    key: "kyc",
    label: "Verification requests",
    description: "New KYC submissions and facility audit requests.",
  },
  {
    key: "bookings",
    label: "Storage bookings",
    description: "New booking requests, confirmations and expiring contracts.",
  },
  {
    key: "orders",
    label: "Order activity",
    description: "Order placement, dispatch, delivery and cancellations.",
  },
  {
    key: "disputes",
    label: "Dispute alerts",
    description: "New disputes, escalations and overdue case reviews.",
  },
  {
    key: "payments",
    label: "Payment failures",
    description: "Failed settlements and payouts returned by the bank.",
  },
  {
    key: "digest",
    label: "Daily operations digest",
    description: "One email each morning summarising platform activity.",
  },
];

function NotificationsSection() {
  const { data, updateSettings } = useAdmin();
  return (
    <SettingsCard
      title="Notification preferences"
      description="Choose which events reach the operations desk. Changes are saved instantly."
    >
      <div className="divide-y divide-border">
        {NOTIFICATION_ROWS.map((row) => (
          <Switch
            key={row.key}
            checked={data.settings.notifications[row.key]}
            onChange={(v) =>
              updateSettings(
                "notifications",
                { [row.key]: v },
                `${row.label} notifications ${v ? "enabled" : "muted"}`,
              )
            }
            label={row.label}
            description={row.description}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Delivery channels:</span>
        {["Email", "In-app", "SMS (critical only)"].map((channel) => (
          <span
            key={channel}
            className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-foreground"
          >
            {channel}
          </span>
        ))}
      </div>
    </SettingsCard>
  );
}

/* ------------------------------------------------------------------ */
/* Security                                                            */
/* ------------------------------------------------------------------ */

function SecuritySection() {
  const { data, updateSettings } = useAdmin();
  const { draft, dirty, set, reset } = useDraft(data.settings.security);
  return (
    <SettingsCard
      title="Security settings"
      description="Protect the admin console with two-factor authentication, session limits and network controls."
      footer={
        <>
          <Button variant="outline" size="lg" onClick={reset} disabled={!dirty}>
            Cancel
          </Button>
          <Button
            size="lg"
            onClick={() => updateSettings("security", draft, "Security settings updated")}
            disabled={!dirty}
          >
            <Save className="size-4" />
            Save security settings
          </Button>
        </>
      }
    >
      <div className="divide-y divide-border">
        <Switch
          checked={draft.twoFactor}
          onChange={(v) => set({ twoFactor: v })}
          label="Two-factor authentication"
          description="Require a one-time code from the authenticator app when an admin signs in."
        />
        <Switch
          checked={draft.ipAllowlist}
          onChange={(v) => set({ ipAllowlist: v })}
          label="Restrict admin access by IP"
          description="Only allow sign-in from the registered office IP ranges."
        />
      </div>
      <div className="mt-4 max-w-xs">
        <Field
          label="Session timeout"
          htmlFor="security-session"
          hint="Admins are signed out after this much inactivity."
        >
          <SelectInput
            id="security-session"
            value={String(draft.sessionMinutes)}
            onChange={(e) => set({ sessionMinutes: Number(e.target.value) })}
          >
            <option value="15">15 minutes</option>
            <option value="30">30 minutes</option>
            <option value="60">60 minutes</option>
            <option value="120">2 hours</option>
          </SelectInput>
        </Field>
      </div>
    </SettingsCard>
  );
}

/* ------------------------------------------------------------------ */
/* System                                                              */
/* ------------------------------------------------------------------ */

function SystemSection() {
  const { data, updateSettings } = useAdmin();
  const info = [
    { label: "Console version", value: "v2.4.1" },
    { label: "API status", value: "Operational" },
    { label: "Data snapshot", value: "Demonstration dataset · 28 Dec 2026" },
    { label: "Region", value: "ap-south-1 (Mumbai)" },
  ];
  return (
    <div className="space-y-4">
      <SettingsCard
        title="System configuration"
        description="Runtime information and platform-wide switches"
      >
        <dl className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
          {info.map((r) => (
            <div key={r.label} className="border-b border-border/70 py-3">
              <dt className="text-xs text-muted-foreground">{r.label}</dt>
              <dd className="mt-0.5 flex items-center gap-2 text-[13px] font-medium text-foreground">
                {r.label === "API status" ? (
                  <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
                ) : null}
                {r.value}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 border-t border-border pt-1">
          <Switch
            checked={data.settings.platform.maintenanceMode}
            onChange={(v) =>
              updateSettings(
                "platform",
                { maintenanceMode: v },
                v ? "Maintenance mode enabled" : "Maintenance mode disabled",
              )
            }
            label="Maintenance mode"
            description="Show a maintenance notice to non-admin users. Admin access is unaffected."
          />
        </div>
      </SettingsCard>
      <InfoNote tone="warning">
        System configuration in this prototype is illustrative. Environment variables, integrations
        and deployment settings are managed on Vercel.
      </InfoNote>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function SettingsPage() {
  const [active, setActive] = useState<SectionId>("profile");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        description="Configure your admin profile, platform rules, role permissions, notifications and security controls."
        meta={<DemoDataBadge />}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[236px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="hidden lg:block">
          <ul className="sticky top-24 space-y-1 rounded-xl border border-border bg-card p-2 shadow-card">
            {SECTIONS.map((s) => {
              const Icon = s.icon;
              const isActive = s.id === active;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setActive(s.id)}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium transition-[background-color,color,transform] duration-200 ease-out",
                      isActive
                        ? "bg-brand-tint text-brand-ink"
                        : "text-muted-foreground hover:translate-x-0.5 hover:bg-secondary hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {s.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0 space-y-4">
          <div className="lg:hidden">
            <Tabs
              ariaLabel="Settings sections"
              variant="pill"
              value={active}
              onChange={(v) => setActive(v as SectionId)}
              tabs={SECTIONS.map((s) => ({ value: s.id, label: s.label }))}
            />
          </div>
          {active === "profile" ? <ProfileSection /> : null}
          {active === "account" ? <AccountSection /> : null}
          {active === "platform" ? <PlatformSection /> : null}
          {active === "roles" ? <RolesSection /> : null}
          {active === "notifications" ? <NotificationsSection /> : null}
          {active === "security" ? <SecuritySection /> : null}
          {active === "system" ? <SystemSection /> : null}
        </div>
      </div>
    </div>
  );
}
