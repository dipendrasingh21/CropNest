import { FormEvent, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LockKeyhole, Mail, Sprout } from "lucide-react";
import type { PublicUserDto } from "@scs/shared-types";
import { loginAdmin, type ApiClientError } from "@/api/client";
import { clearStoredSession, writeStoredSession } from "@/utils/session";
import { TurnstileChallenge } from "@/components/TurnstileChallenge";

interface LoginPageProps {
  onAuthChange: (user: PublicUserDto | null) => void;
}

export function LoginPage({ onAuthChange }: LoginPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [helpMessage, setHelpMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [captchaRequired, setCaptchaRequired] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() ?? "";

  const redirectPath = useMemo(() => {
    const state = location.state as { from?: string } | null;
    return state?.from ?? "/admin/dashboard";
  }, [location.state]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!identifier.trim() || !password.trim()) {
      setError("Email/username and password are required.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await loginAdmin({
        identifier,
        password,
        ...(captchaToken ? { captchaToken } : {}),
      });
      const sessionUser = response.user;

      if (sessionUser.role !== "ADMIN" && sessionUser.role !== "SUPER_ADMIN") {
        clearStoredSession();
        onAuthChange(null);
        setError("This account does not have administrator access.");
        return;
      }

      writeStoredSession({
        user: sessionUser,
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      });
      onAuthChange(sessionUser);
      navigate(redirectPath, { replace: true });
    } catch (caughtError) {
      const message =
        caughtError instanceof Error ? caughtError.message : "Login failed. Please try again.";
      const code = caughtError instanceof Error ? (caughtError as ApiClientError).code : undefined;
      if (code === "CAPTCHA_REQUIRED" || code === "CAPTCHA_INVALID") {
        setCaptchaRequired(true);
      }
      if (captchaToken) {
        setCaptchaToken("");
        setCaptchaResetKey((current) => current + 1);
      }
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-screen">
      <section className="login-visual" aria-label="CropNext farm and produce operations">
        <img
          className="login-visual-image"
          src="/images/loginpageimg.jpeg"
          alt="Farmers, greenhouse, and fresh produce at sunset"
        />
        <div className="login-visual-shade" aria-hidden="true" />
        <div className="login-visual-brand">
          <img src="/images/cropnext-logo.jpeg" alt="" />
          <span>CropNext</span>
        </div>
        <p className="login-visual-caption">A better harvest starts with a better connection.</p>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="login-brand">
            <img src="/images/cropnext-logo.jpeg" alt="" />
            <span>CropNext</span>
          </div>

          <div className="auth-header">
            <h1 aria-label="Admin Sign In">Admin Login</h1>
            <p>Welcome back. Sign in to your admin account.</p>
          </div>

          <form className="form-stack login-form" onSubmit={handleSubmit} noValidate>
            <div className="form-field login-field">
              <label htmlFor="identifier">Email, phone, username, or login ID</label>
              <div className="login-input-wrap">
                <Mail size={19} aria-hidden="true" />
                <input
                  id="identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="Email, phone, username, or CN-000001"
                />
              </div>
            </div>

            <div className="form-field login-field">
              <label htmlFor="password">Password</label>
              <div className="login-input-wrap">
                <LockKeyhole size={19} aria-hidden="true" />
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                />
              </div>
            </div>

            <div className="login-help-row">
              <button
                type="button"
                className="login-text-button"
                onClick={() =>
                  setHelpMessage("Contact your platform support team to reset your password.")
                }
              >
                Forgot Password?
              </button>
            </div>

            {captchaRequired ? (
              turnstileSiteKey ? (
                <TurnstileChallenge
                  key={captchaResetKey}
                  siteKey={turnstileSiteKey}
                  onToken={setCaptchaToken}
                />
              ) : (
                <p className="form-error" role="alert">
                  CAPTCHA is required, but the public Turnstile site key is not configured.
                </p>
              )
            ) : null}

            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}
            {helpMessage ? (
              <p className="login-help-message" role="status">
                {helpMessage}
              </p>
            ) : null}

            <button
              type="submit"
              className="primary-button login-submit"
              disabled={isSubmitting || (captchaRequired && (!turnstileSiteKey || !captchaToken))}
            >
              {isSubmitting ? "Signing in…" : "Sign In"}
            </button>
          </form>

          <p className="login-support">
            Don&apos;t have an account?{" "}
            <button
              type="button"
              className="login-text-button"
              onClick={() =>
                setHelpMessage("Contact your platform support team to request an admin account.")
              }
            >
              Contact Support
            </button>
          </p>
          <div className="login-secure-note">
            <Sprout size={15} aria-hidden="true" /> Secure administrator access
          </div>
        </div>
      </section>
    </main>
  );
}
