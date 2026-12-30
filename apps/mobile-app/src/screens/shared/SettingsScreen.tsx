import { Building2, Landmark, LogOut, Moon, RotateCcw, ShieldCheck, Sun } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge, Button, SelectInput } from "../../components/ui";
import { roleLabels } from "../../config/nav";
import { cn } from "../../lib/cn";
import { useStore } from "../../store/store";
import { ConfirmDialog } from "./ConfirmDialog";
import { DetailSection } from "./Detail";
import { FormFields, useForm, type FormField } from "./Form";
import { Page } from "./Page";

const businessFields: FormField[] = [
  {
    name: "businessName",
    label: "Business name",
    required: true,
    span: 2,
    placeholder: "Yadav Farms",
  },
  { name: "contactPhone", label: "Contact phone", type: "tel", required: true },
  { name: "gstin", label: "GSTIN", placeholder: "Optional · 15-character GSTIN", hint: "Optional" },
  {
    name: "address",
    label: "Registered address",
    span: 2,
    placeholder: "Village, district, state",
  },
];

const payoutFields: FormField[] = [
  { name: "bankAccount", label: "Bank account", placeholder: "XXXX XXXX 4821" },
  { name: "ifsc", label: "IFSC code", placeholder: "SBIN0001234" },
  { name: "upiId", label: "UPI ID", span: 2, placeholder: "yourname@upi" },
];

function ToggleRow({
  title,
  body,
  checked,
  onChange,
}: {
  title: string;
  body: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition hover:bg-surface2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-bold">{title}</span>
        <span className="block text-[11.5px] text-muted">{body}</span>
      </span>
      <span
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full transition",
          checked ? "bg-brand" : "bg-line",
        )}
      >
        <span
          className={cn(
            "absolute top-1 h-5 w-5 rounded-full bg-surface shadow-card transition-all",
            checked ? "left-6" : "left-1",
          )}
        />
      </span>
    </button>
  );
}

export function SettingsScreen() {
  const navigate = useNavigate();
  const {
    role,
    profile,
    settings,
    updateSettings,
    updateAccount,
    theme,
    toggleTheme,
    resetDemo,
    toast,
  } = useStore();
  const [restoreOpen, setRestoreOpen] = useState(false);

  const businessForm = useForm(
    {
      businessName: settings.businessName,
      contactPhone: settings.contactPhone,
      gstin: settings.gstin,
      address: settings.address,
    },
    businessFields,
  );
  const payoutForm = useForm(
    { bankAccount: settings.bankAccount, ifsc: settings.ifsc, upiId: settings.upiId },
    payoutFields,
  );

  if (!role) return null;

  const saveBusiness = () => {
    if (!businessForm.validate()) return;
    updateSettings({
      businessName: businessForm.values.businessName.trim(),
      contactPhone: businessForm.values.contactPhone.trim(),
      gstin: businessForm.values.gstin.trim(),
      address: businessForm.values.address.trim(),
    });
    updateAccount({
      org: businessForm.values.businessName.trim(),
      phone: businessForm.values.contactPhone.trim(),
      place: businessForm.values.address.trim(),
    });
    toast("Business profile saved");
  };

  const savePayout = () => {
    if (!payoutForm.validate()) return;
    updateSettings({
      bankAccount: payoutForm.values.bankAccount.trim(),
      ifsc: payoutForm.values.ifsc.trim().toUpperCase(),
      upiId: payoutForm.values.upiId.trim(),
    });
    toast("Payout details saved");
  };

  const orgLink =
    role === "buyer" ? "/buyer/organization" : role === "fpo" ? "/fpo/organization" : null;

  return (
    <Page
      title="Settings"
      subtitle={`Manage your ${roleLabels[role].toLowerCase()} workspace profile, payouts, alerts and security.`}
      action={<Badge tone="brand">{roleLabels[role]} workspace</Badge>}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <DetailSection
          title="Business profile"
          action={
            <span className="grid h-8 w-8 place-items-center rounded-full bg-mint text-brand dark:text-brandInk">
              <Building2 className="h-4 w-4" />
            </span>
          }
        >
          <FormFields
            fields={businessFields}
            values={businessForm.values}
            errors={businessForm.errors}
            onChange={businessForm.setValue}
          />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={saveBusiness}>
              Save changes
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                businessForm.reset({
                  businessName: settings.businessName,
                  contactPhone: settings.contactPhone,
                  gstin: settings.gstin,
                  address: settings.address,
                })
              }
            >
              Reset fields
            </Button>
          </div>
        </DetailSection>

        <DetailSection
          title="Bank & payouts"
          action={
            <span className="grid h-8 w-8 place-items-center rounded-full bg-mint text-brand dark:text-brandInk">
              <Landmark className="h-4 w-4" />
            </span>
          }
        >
          <FormFields
            fields={payoutFields}
            values={payoutForm.values}
            errors={payoutForm.errors}
            onChange={payoutForm.setValue}
          />
          <div className="mt-4">
            <Button size="sm" onClick={savePayout}>
              Save payout details
            </Button>
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
            Payouts are simulated in this frontend demo. No real transfers are made.
          </p>
        </DetailSection>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DetailSection title="Notifications">
          <div className="flex flex-col">
            <ToggleRow
              title="Email alerts"
              body="Order, bid and payment updates on email"
              checked={settings.emailAlerts}
              onChange={() => updateSettings({ emailAlerts: !settings.emailAlerts })}
            />
            <ToggleRow
              title="SMS alerts"
              body="Delivery and payment SMS on your phone"
              checked={settings.smsAlerts}
              onChange={() => updateSettings({ smsAlerts: !settings.smsAlerts })}
            />
            <ToggleRow
              title="Push notifications"
              body="Real-time push alerts in the app"
              checked={settings.pushAlerts}
              onChange={() => updateSettings({ pushAlerts: !settings.pushAlerts })}
            />
            <ToggleRow
              title="Price alerts"
              body="Mandi price moves for your crops"
              checked={settings.priceAlerts}
              onChange={() => updateSettings({ priceAlerts: !settings.priceAlerts })}
            />
            <ToggleRow
              title="Bid alerts"
              body="New bids, counter-offers and acceptances"
              checked={settings.bidAlerts}
              onChange={() => updateSettings({ bidAlerts: !settings.bidAlerts })}
            />
            <ToggleRow
              title="Weekly market digest"
              body="Sunday summary of prices and lots"
              checked={settings.weeklyDigest}
              onChange={() => updateSettings({ weeklyDigest: !settings.weeklyDigest })}
            />
          </div>
        </DetailSection>

        <div className="flex flex-col gap-4">
          <DetailSection title="Appearance & language">
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface2/60 px-3 py-3">
              <div>
                <p className="text-[13.5px] font-bold">Theme</p>
                <p className="text-[11.5px] text-muted">
                  {theme === "dark" ? "Dark theme is on" : "Light theme is on"}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={toggleTheme}>
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {theme === "dark" ? "Switch to light" : "Switch to dark"}
              </Button>
            </div>
            <label className="mt-3 block">
              <span className="mb-1.5 block text-[12px] font-semibold">Language</span>
              <SelectInput
                value={settings.language}
                onChange={(event) => {
                  updateSettings({ language: event.target.value as typeof settings.language });
                  toast(`Language set to ${event.target.value}`, "info");
                }}
              >
                <option value="English">English</option>
                <option value="हिन्दी">हिन्दी</option>
              </SelectInput>
            </label>
          </DetailSection>

          <DetailSection
            title="Security"
            action={
              <span className="grid h-8 w-8 place-items-center rounded-full bg-mint text-brand dark:text-brandInk">
                <ShieldCheck className="h-4 w-4" />
              </span>
            }
          >
            <div className="flex flex-col">
              <ToggleRow
                title="Two-factor authentication"
                body="Ask for a code on every new device"
                checked={settings.twoFactor}
                onChange={() => {
                  updateSettings({ twoFactor: !settings.twoFactor });
                  toast(
                    settings.twoFactor
                      ? "Two-factor turned off"
                      : "Two-factor turned on (simulated)",
                    "info",
                  );
                }}
              />
              <button
                type="button"
                onClick={() => navigate("/forgot-password")}
                className="flex items-center justify-between rounded-2xl px-2 py-2.5 text-left transition hover:bg-surface2"
              >
                <span>
                  <span className="block text-[13.5px] font-bold">Change password</span>
                  <span className="block text-[11.5px] text-muted">
                    Use the reset flow with a demo code
                  </span>
                </span>
                <span className="text-[12px] font-semibold text-brand dark:text-mintStrong">
                  Reset
                </span>
              </button>
            </div>
          </DetailSection>
        </div>
      </div>

      <DetailSection title="Workspace & data">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold">
              {profile?.person} · {profile?.org}
            </p>
            <p className="text-[12px] text-muted">
              {profile?.place} · {roleLabels[role]} workspace
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {orgLink ? (
              <Button size="sm" variant="secondary" onClick={() => navigate(orgLink)}>
                Organization profile
              </Button>
            ) : null}
            <Button size="sm" variant="outline" onClick={() => setRestoreOpen(true)}>
              <RotateCcw className="h-4 w-4" /> Restore demo data
            </Button>
            <Button size="sm" variant="danger" onClick={() => navigate("/logout")}>
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </div>
        </div>
      </DetailSection>

      <ConfirmDialog
        open={restoreOpen}
        onClose={() => setRestoreOpen(false)}
        onConfirm={resetDemo}
        title="Restore demo data?"
        body="Farms, crops, harvests, bookings, bids, invoices and settings texts will return to their original demo values. Your signed-in session stays active."
        confirmLabel="Restore demo data"
        tone="danger"
      />
    </Page>
  );
}
