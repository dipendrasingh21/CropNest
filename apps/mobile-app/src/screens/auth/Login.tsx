import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Card, Field, TextInput } from "../../components/ui";
import { roleLabels } from "../../config/nav";
import { useStore } from "../../store/store";
import type { Account, RoleKey } from "../../types";
import { AuthLayout } from "./AuthLayout";
import { PasswordInput } from "../shared/Form";

const roleKeys: RoleKey[] = ["farmer", "buyer", "transporter", "storage", "fpo"];

function nextRoute(account: Account): string {
  if (!account.verified) return "/verify-email";
  if (!account.onboarded) return "/onboarding";
  return `/${account.role}`;
}

export function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { login, accounts, toast, rememberSession: storedRememberSession } = useStore();
  const roleParam = params.get("role");
  const presetRole = roleKeys.includes(roleParam as RoleKey) ? (roleParam as RoleKey) : null;
  const demoAccount = presetRole ? accounts.find((account) => account.role === presetRole) : null;

  const [identifier, setIdentifier] = useState(demoAccount?.email ?? "");
  const [password, setPassword] = useState("");
  const [rememberSession, setRememberSession] = useState(storedRememberSession);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [captchaValue, setCaptchaValue] = useState("");
  const [errors, setErrors] = useState<{ identifier?: string; password?: string; form?: string }>(
    {},
  );

  const submit = () => {
    const next: typeof errors = {};
    if (!identifier.trim()) next.identifier = "Enter your email, phone, username, or login ID.";
    if (!password) next.password = "Enter your password";
    if (failedAttempts >= 3 && !captchaValue.trim()) {
      next.form = "Complete the CAPTCHA placeholder before trying again.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const result = login(identifier, password, rememberSession);
    if (!result.ok || !result.account) {
      setFailedAttempts((attempts) => attempts + 1);
      setCaptchaValue("");
      setErrors({ form: result.error ?? "Invalid identifier or password." });
      return;
    }
    setFailedAttempts(0);
    toast(`Welcome back, ${result.account.name.split(" ")[0]}`);
    navigate(nextRoute(result.account), { replace: true });
  };

  const fillDemo = () => {
    if (!demoAccount) return;
    setIdentifier(demoAccount.email);
    setPassword(demoAccount.password);
    setErrors({});
  };

  if (import.meta.env.PROD) {
    return (
      <AuthLayout
        title="Demo sign in unavailable"
        subtitle="DEMO ONLY authentication is disabled in production builds."
      >
        <Card className="border border-warning/30 bg-warning/5 p-5 text-[13px] leading-relaxed text-muted">
          This frontend demo does not connect to a production authentication service.
        </Card>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Sign in to CropNest"
      subtitle="Sign in with an email, phone, username, or login ID. Your account determines your role."
      footer={
        <div className="flex flex-col gap-2 text-center text-[12.5px] text-muted">
          <p>
            New to CropNest?{" "}
            <Link to="/register" className="font-semibold text-brand dark:text-mintStrong">
              Create an account
            </Link>
          </p>
          <p>
            Just exploring?{" "}
            <Link to="/demo-login" className="font-semibold text-brand dark:text-mintStrong">
              Open demo accounts
            </Link>
          </p>
        </div>
      }
    >
      <Card className="p-5 lg:p-6">
        <p className="mb-4 rounded-xl border border-warning/30 bg-warning/5 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-warning">
          DEMO ONLY · no backend authentication
        </p>
        {presetRole && demoAccount ? (
          <div className="mb-4 flex items-center gap-3 rounded-2xl border border-dashed border-mintStrong bg-mint/50 p-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-brand shadow-card dark:text-mintStrong">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold">
                {roleLabels[presetRole]} demo · {demoAccount.name}
              </p>
              <p className="truncate text-[11.5px] text-muted">{demoAccount.email} · demo1234</p>
            </div>
            <Button size="sm" variant="secondary" onClick={fillDemo}>
              Fill
            </Button>
          </div>
        ) : (
          <div className="mb-4 flex items-center gap-2 text-[12px] font-semibold text-muted">
            <KeyRound className="h-4 w-4" />
            <Link to="/demo-login" className="text-brand hover:underline dark:text-mintStrong">
              Browse the five demo accounts
            </Link>{" "}
            to prefill an identifier.
          </div>
        )}

        <form
          className="flex flex-col gap-3.5"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <Field label="Email / phone / username / login ID" error={errors.identifier}>
            <TextInput
              type="text"
              autoComplete="username"
              placeholder="e.g. farmer_user or CN-100001"
              value={identifier}
              onChange={(event) => {
                setIdentifier(event.target.value);
                setErrors((current) => ({ ...current, identifier: undefined, form: undefined }));
              }}
            />
          </Field>
          <Field
            label="Password"
            error={errors.password}
            hint={
              <button
                type="button"
                onClick={() => navigate("/forgot-password")}
                className="font-semibold text-brand hover:underline dark:text-mintStrong"
              >
                Forgot password?
              </button>
            }
          >
            <PasswordInput
              value={password}
              onChange={(value) => {
                setPassword(value);
                setErrors((current) => ({ ...current, password: undefined, form: undefined }));
              }}
              autoComplete="current-password"
              placeholder="Enter your password"
              ariaLabel="Password"
            />
          </Field>

          {failedAttempts >= 3 ? (
            <Field label="CAPTCHA verification">
              <div className="rounded-xl border border-dashed border-line bg-surface2/60 p-3">
                <p className="text-[12px] font-semibold">CAPTCHA placeholder · demo verification</p>
                <TextInput
                  type="text"
                  autoComplete="off"
                  placeholder="Type any value to continue"
                  value={captchaValue}
                  onChange={(event) => {
                    setCaptchaValue(event.target.value);
                    setErrors((current) => ({ ...current, form: undefined }));
                  }}
                />
              </div>
            </Field>
          ) : null}

          <label className="flex items-center gap-2 text-[12px] font-medium text-muted">
            <input
              type="checkbox"
              checked={rememberSession}
              onChange={(event) => setRememberSession(event.target.checked)}
              className="h-4 w-4 rounded border-line accent-brand"
            />
            Remember this demo session on this device
          </label>

          {errors.form ? (
            <p
              role="alert"
              className="rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12.5px] font-medium text-danger"
            >
              {errors.form}
            </p>
          ) : null}

          <Button type="submit" size="lg" full>
            Sign in <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <p className="mt-4 rounded-2xl bg-surface2/70 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-muted">
          Demo accounts use the password <span className="font-semibold text-ink">demo1234</span>.
          After three failed attempts, complete the CAPTCHA placeholder to try again.
        </p>
      </Card>
    </AuthLayout>
  );
}
