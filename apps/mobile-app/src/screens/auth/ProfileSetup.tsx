import { UserRound } from "lucide-react";
import { useMemo } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Button, Card } from "../../components/ui";
import { roleLabels } from "../../config/nav";
import { useStore } from "../../store/store";
import type { RoleKey } from "../../types";
import { AuthLayout } from "./AuthLayout";
import { FormFields, useForm, type FormField } from "../shared/Form";

export function ProfileSetup() {
  const navigate = useNavigate();
  const { sessionAccount, completeOnboarding, toast } = useStore();

  const role: RoleKey | null = sessionAccount?.role ?? null;

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "name",
        label: "Your name",
        required: true,
        span: 2,
        placeholder: "e.g. Ramesh Yadav",
        autoComplete: "name",
      },
      {
        name: "org",
        label: role === "farmer" ? "Farm name" : role === "fpo" ? "FPO name" : "Business name",
        required: true,
        span: 2,
        placeholder: "Shown on lots, bids and invoices",
        autoComplete: "organization",
      },
      {
        name: "place",
        label: "Village / city",
        required: true,
        placeholder: "e.g. Chhata, Mathura",
      },
      {
        name: "phone",
        label: "Phone number",
        type: "tel",
        required: true,
        placeholder: "+91 98765 43210",
        autoComplete: "tel",
      },
    ],
    [role],
  );

  const form = useForm(
    {
      name: sessionAccount?.name ?? "",
      org: sessionAccount?.org ?? "",
      place: sessionAccount?.place ?? "",
      phone: sessionAccount?.phone ?? "",
    },
    fields,
  );

  if (!sessionAccount) return <Navigate to="/login" replace />;
  if (!sessionAccount.verified) return <Navigate to="/verify-email" replace />;
  if (!role) return <Navigate to="/login" replace />;

  const submit = () => {
    if (!form.validate()) return;
    completeOnboarding({
      name: form.values.name,
      org: form.values.org,
      place: form.values.place,
      phone: form.values.phone,
    });
    toast("Profile ready · welcome to CropNest");
    navigate(`/${role}`, { replace: true });
  };

  return (
    <AuthLayout
      title="Set up your profile"
      subtitle={`This is how you'll appear across your ${roleLabels[role].toLowerCase()} workspace — on lots, bids, bookings and invoices.`}
      footer={
        <p className="text-center text-[12.5px] text-muted">
          You can change these details any time from Settings.
        </p>
      }
    >
      <Card className="p-5 lg:p-6">
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-surface2/70 p-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mint text-brand dark:text-mintStrong">
            <UserRound className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[12.5px] font-bold">Signed in as {sessionAccount.email}</p>
            <p className="text-[11.5px] text-muted">
              {roleLabels[role]} account · setup step 2 of 2
            </p>
          </div>
        </div>

        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <FormFields
            fields={fields}
            values={form.values}
            errors={form.errors}
            onChange={form.setValue}
          />
          <Button type="submit" size="lg" full>
            Finish setup &amp; open workspace
          </Button>
        </form>
      </Card>
    </AuthLayout>
  );
}
