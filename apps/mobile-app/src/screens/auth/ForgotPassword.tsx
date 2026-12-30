import { ArrowLeft, MailCheck } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Card, Field, TextInput } from "../../components/ui";
import { useStore } from "../../store/store";
import { AuthLayout } from "./AuthLayout";

export function ForgotPassword() {
  const navigate = useNavigate();
  const { requestPasswordReset } = useStore();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [code, setCode] = useState<string | null>(null);

  const submit = () => {
    setError("");
    const value = email.trim();
    if (!value) {
      setError("Enter the email linked to your account");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError("Enter a valid email address");
      return;
    }
    const result = requestPasswordReset(value);
    if (!result.ok) {
      setError(result.error ?? "Could not start the reset.");
      return;
    }
    setCode(result.code ?? null);
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your account email and we'll generate a one-time reset code. This demo shows the code on screen instead of sending email."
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
        {code ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 rounded-2xl border border-dashed border-mintStrong bg-mint/50 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface text-brand shadow-card dark:text-mintStrong">
                <MailCheck className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold">Reset code generated</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
                  For <span className="font-semibold text-ink">{email.trim().toLowerCase()}</span>,
                  your demo reset code is:
                </p>
                <p className="tnum mt-2 text-[26px] font-extrabold tracking-[0.3em] text-brand dark:text-mintStrong">
                  {code}
                </p>
              </div>
            </div>
            <Button
              full
              size="lg"
              onClick={() =>
                navigate(`/reset-password?email=${encodeURIComponent(email.trim().toLowerCase())}`)
              }
            >
              Continue to reset password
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
            <Field label="Email address" error={error}>
              <TextInput
                type="email"
                autoComplete="email"
                placeholder="you@cropnest.demo"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                }}
              />
            </Field>
            <Button type="submit" size="lg" full>
              Send reset code
            </Button>
            <p className="text-[11.5px] leading-relaxed text-muted">
              Demo emails: ramesh@cropnest.demo, anil@cropnest.demo, deepak@cropnest.demo,
              rakesh@cropnest.demo, vikram@cropnest.demo.
            </p>
          </form>
        )}
      </Card>
    </AuthLayout>
  );
}
