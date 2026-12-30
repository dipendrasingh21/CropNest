import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Card } from "../../components/ui";
import { roleLabels } from "../../config/nav";
import { useStore } from "../../store/store";
import type { RoleKey } from "../../types";
import { AuthLayout } from "./AuthLayout";
import { FormFields, useForm, type FormField } from "../shared/Form";

const roleKeys: RoleKey[] = ["farmer", "buyer", "transporter", "storage", "fpo"];

export function Register() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { register, toast } = useStore();
  const roleParam = params.get("role");
  const initialRole = roleKeys.includes(roleParam as RoleKey) ? (roleParam as RoleKey) : "farmer";

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "name",
        label: "Full name",
        required: true,
        span: 2,
        placeholder: "e.g. Ramesh Yadav",
        autoComplete: "name",
      },
      {
        name: "role",
        label: "I am a",
        type: "select",
        required: true,
        options: roleKeys.map((role) => ({ value: role, label: roleLabels[role] })),
      },
      {
        name: "org",
        label: "Farm / business name",
        required: true,
        placeholder: "e.g. Yadav Farms",
        autoComplete: "organization",
      },
      {
        name: "email",
        label: "Email address",
        type: "email",
        required: true,
        placeholder: "you@example.com",
        autoComplete: "email",
      },
      {
        name: "phone",
        label: "Phone number",
        type: "tel",
        required: true,
        placeholder: "+91 98765 43210",
        autoComplete: "tel",
      },
      {
        name: "place",
        label: "Village / city",
        required: true,
        span: 2,
        placeholder: "e.g. Chhata, Mathura",
      },
      {
        name: "password",
        label: "Password",
        type: "password",
        required: true,
        placeholder: "At least 8 characters",
        autoComplete: "new-password",
      },
      {
        name: "confirm",
        label: "Confirm password",
        type: "password",
        required: true,
        placeholder: "Repeat your password",
        autoComplete: "new-password",
      },
    ],
    [],
  );

  const form = useForm(
    {
      name: "",
      role: initialRole,
      org: "",
      email: "",
      phone: "",
      place: "",
      password: "",
      confirm: "",
    },
    fields,
  );
  const [terms, setTerms] = useState(false);
  const [formError, setFormError] = useState("");
  const [termsError, setTermsError] = useState("");

  const submit = () => {
    setFormError("");
    setTermsError("");
    const valid = form.validate();
    let extraValid = true;
    if (form.values.password !== form.values.confirm) {
      form.setErrors((current) => ({ ...current, confirm: "Passwords do not match" }));
      extraValid = false;
    }
    if (!terms) {
      setTermsError("Accept the demo terms to continue");
      extraValid = false;
    }
    if (!valid || !extraValid) return;

    const result = register({
      name: form.values.name,
      email: form.values.email,
      password: form.values.password,
      role: form.values.role as RoleKey,
      org: form.values.org,
      phone: form.values.phone,
      place: form.values.place,
    });
    if (!result.ok) {
      setFormError(result.error ?? "Could not create the account.");
      return;
    }
    toast("Account created · verify your email to continue");
    navigate("/verify-email", { replace: true });
  };

  return (
    <AuthLayout
      title="Create your CropNest account"
      subtitle="One account for your role workspace — farmers, buyers, transporters, storage owners and FPOs."
      footer={
        <p className="text-center text-[12.5px] text-muted">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand dark:text-mintStrong">
            Sign in
          </Link>
        </p>
      }
    >
      <Card className="p-5 lg:p-6">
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

          <label className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-muted">
            <input
              type="checkbox"
              checked={terms}
              onChange={(event) => {
                setTerms(event.target.checked);
                setTermsError("");
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--brand))]"
            />
            <span>
              I understand this is a frontend demo and that payments, grading and tracking are
              simulated with sample data.
            </span>
          </label>
          {termsError ? (
            <p className="-mt-2 text-[12px] font-medium text-danger">{termsError}</p>
          ) : null}

          {formError ? (
            <p
              role="alert"
              className="rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12.5px] font-medium text-danger"
            >
              {formError}
            </p>
          ) : null}

          <Button type="submit" size="lg" full>
            Create account
          </Button>
        </form>
      </Card>
    </AuthLayout>
  );
}
