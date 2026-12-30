import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Card, Field, TextInput } from "../../components/ui";
import { useStore } from "../../store/store";
import { AuthLayout } from "./AuthLayout";
import { PasswordInput } from "../shared/Form";

export function ResetPassword() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { resetPassword, pendingReset, toast } = useStore();

  const [email, setEmail] = useState(params.get("email") ?? pendingReset?.email ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{
    email?: string;
    code?: string;
    password?: string;
    confirm?: string;
    form?: string;
  }>({});
  const [done, setDone] = useState(false);

  const submit = () => {
    const next: typeof errors = {};
    if (!email.trim()) next.email = "Enter your account email";
    if (!code.trim()) next.code = "Enter the 6-digit reset code";
    else if (!/^\d{6}$/.test(code.trim())) next.code = "Reset code must be 6 digits";
    if (!password) next.password = "Enter a new password";
    else if (password.length < 8) next.password = "Use at least 8 characters";
    if (password !== confirm) next.confirm = "Passwords do not match";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const result = resetPassword(email, code, password);
    if (!result.ok) {
      setErrors({ form: result.error ?? "Could not reset the password." });
      return;
    }
    toast("Password updated · sign in with your new password");
    setDone(true);
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Enter the reset code from the previous step and choose a new password for your account."
      footer={
        <p className="text-center text-[12.5px] text-muted">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 font-semibold text-brand dark:text-mintStrong"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
          </Link>
        </p>
      }
    >
      <Card className="p-5 lg:p-6">
        {done ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 rounded-2xl border border-dashed border-success/40 bg-success/10 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
              <div>
                <p className="text-[13.5px] font-bold">Password reset complete</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
                  You can now sign in to CropNest with your new password.
                </p>
              </div>
            </div>
            <Button full size="lg" onClick={() => navigate("/login", { replace: true })}>
              Go to sign in
            </Button>
          </div>
        ) : (
          <form
            className="flex flex-col gap-3.5"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            {pendingReset ? (
              <p className="rounded-2xl bg-surface2/70 px-3.5 py-2.5 text-[12px] leading-relaxed text-muted">
                Demo reset code for{" "}
                <span className="font-semibold text-ink">{pendingReset.email}</span>:{" "}
                <span className="tnum font-bold tracking-[0.2em] text-brand dark:text-mintStrong">
                  {pendingReset.code}
                </span>
              </p>
            ) : (
              <p className="rounded-2xl border border-dashed border-line px-3.5 py-2.5 text-[12px] leading-relaxed text-muted">
                No reset request found yet.{" "}
                <Link
                  to="/forgot-password"
                  className="font-semibold text-brand dark:text-mintStrong"
                >
                  Request a code first
                </Link>
                .
              </p>
            )}

            <Field label="Email address" error={errors.email}>
              <TextInput
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setErrors((current) => ({ ...current, email: undefined, form: undefined }));
                }}
              />
            </Field>
            <Field label="Reset code" error={errors.code} hint="6 digits">
              <TextInput
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                  setErrors((current) => ({ ...current, code: undefined, form: undefined }));
                }}
                className="tnum tracking-[0.3em]"
              />
            </Field>
            <Field label="New password" error={errors.password}>
              <PasswordInput
                value={password}
                onChange={(value) => {
                  setPassword(value);
                  setErrors((current) => ({ ...current, password: undefined, form: undefined }));
                }}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                ariaLabel="New password"
              />
            </Field>
            <Field label="Confirm new password" error={errors.confirm}>
              <PasswordInput
                value={confirm}
                onChange={(value) => {
                  setConfirm(value);
                  setErrors((current) => ({ ...current, confirm: undefined, form: undefined }));
                }}
                autoComplete="new-password"
                placeholder="Repeat new password"
                ariaLabel="Confirm new password"
              />
            </Field>

            {errors.form ? (
              <p
                role="alert"
                className="rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12.5px] font-medium text-danger"
              >
                {errors.form}
              </p>
            ) : null}

            <Button type="submit" size="lg" full>
              Reset password
            </Button>
          </form>
        )}
      </Card>
    </AuthLayout>
  );
}
