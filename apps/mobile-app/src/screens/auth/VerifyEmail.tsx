import { MailCheck, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Button, Card } from "../../components/ui";
import { useStore } from "../../store/store";
import { AuthLayout } from "./AuthLayout";

export function VerifyEmail() {
  const navigate = useNavigate();
  const { sessionAccount, verificationCode, verifyEmail, resendVerification, toast } = useStore();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [resent, setResent] = useState(false);

  if (!sessionAccount) return <Navigate to="/login" replace />;

  const submit = () => {
    setError("");
    if (code.trim().length !== 6) {
      setError("Enter the 6-digit verification code.");
      return;
    }
    const ok = verifyEmail(code);
    if (!ok) {
      setError("That code doesn't match. Use the demo code 123456.");
      return;
    }
    toast("Email verified");
    navigate("/onboarding", { replace: true });
  };

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="We've sent a 6-digit verification code to your email. In this frontend demo the code is shown below."
      footer={
        <p className="text-center text-[12.5px] text-muted">
          Wrong account?{" "}
          <Link to="/logout" className="font-semibold text-brand dark:text-mintStrong">
            Sign out
          </Link>
        </p>
      }
    >
      <Card className="p-5 lg:p-6">
        <div className="flex items-start gap-3 rounded-2xl border border-dashed border-mintStrong bg-mint/50 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface text-brand shadow-card dark:text-mintStrong">
            <MailCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold break-all">{sessionAccount.email}</p>
            <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
              Demo verification code:{" "}
              <span className="tnum font-bold tracking-[0.2em] text-brand dark:text-mintStrong">
                {verificationCode ?? "123456"}
              </span>
            </p>
          </div>
        </div>

        <form
          className="mt-4 flex flex-col gap-3.5"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div>
            <label htmlFor="verify-code" className="mb-1.5 block text-[12px] font-semibold">
              Verification code
            </label>
            <input
              id="verify-code"
              inputMode="numeric"
              maxLength={6}
              autoComplete="one-time-code"
              placeholder="000000"
              value={code}
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                setError("");
              }}
              className="tnum w-full rounded-2xl border border-line bg-surface2/60 px-4 py-3 text-center text-[24px] font-bold tracking-[0.4em] text-ink outline-none transition placeholder:text-muted/50 focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/15"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "verify-error" : undefined}
            />
          </div>

          {error ? (
            <p id="verify-error" role="alert" className="text-[12px] font-medium text-danger">
              {error}
            </p>
          ) : null}

          <Button type="submit" size="lg" full>
            Verify email
          </Button>
          <Button
            type="button"
            variant="ghost"
            full
            onClick={() => {
              resendVerification();
              setResent(true);
            }}
          >
            <RefreshCw className="h-4 w-4" /> Resend code
          </Button>
          {resent ? (
            <p role="status" className="text-center text-[12px] font-medium text-success">
              A fresh 6-digit code has been generated (demo: 123456).
            </p>
          ) : null}
        </form>
      </Card>
    </AuthLayout>
  );
}
