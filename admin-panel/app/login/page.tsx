"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthContext } from "@/components/providers/auth-provider";

export default function LoginPage() {
  const router = useRouter();
  const { login, state, error: authError } = useAuthContext();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [showCaptcha, setShowCaptcha] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Block rendering in production
  if (process.env.NODE_ENV === "production") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">Admin Panel</h1>
          <p className="text-muted-foreground mb-6">
            Demo authentication is disabled in production.
          </p>
          <p className="text-sm text-muted-foreground">
            Please use your production authentication method.
          </p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    // If logged in, redirect to dashboard
    if (state === "logged-in") {
      router.push("/overview");
    }
  }, [state, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setIsSubmitting(true);

    if (!identifier.trim() || !password.trim()) {
      setLocalError("Please fill in all fields");
      setIsSubmitting(false);
      return;
    }

    if (showCaptcha && !captchaToken.trim()) {
      setLocalError("Please verify you are not a robot");
      setIsSubmitting(false);
      return;
    }

    try {
      const success = await login(identifier, password, captchaToken);

      if (success) {
        // Success - context will trigger redirect via useEffect
        return;
      }

      // Failed login
      const newAttempts = failedAttempts + 1;
      setFailedAttempts(newAttempts);

      if (newAttempts >= 3) {
        setShowCaptcha(true);
      }

      setLocalError(authError || "Invalid credentials");
    } catch (err) {
      setLocalError("An error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground">CropNest Admin</h1>
          <p className="text-muted-foreground text-sm">⚠️ DEMO ONLY - For testing purposes only</p>
        </div>

        {/* Login Form */}
        <div className="border border-border rounded-lg p-6 bg-card">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Error Message */}
            {localError && (
              <div className="p-3 bg-destructive/10 border border-destructive/50 rounded text-sm text-destructive">
                {localError}
              </div>
            )}

            {/* Identifier Input */}
            <div className="space-y-2">
              <label htmlFor="identifier" className="block text-sm font-medium text-foreground">
                Email / Username / Login ID
              </label>
              <input
                id="identifier"
                type="text"
                placeholder="e.g., admin@cropnest.dev or CN-000002"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3 py-2 border border-border rounded bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>

            {/* Password Input */}
            <div className="space-y-2">
              <label htmlFor="password" className="block text-sm font-medium text-foreground">
                Password
              </label>
              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3 py-2 border border-border rounded bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>

            {/* Captcha Placeholder */}
            {showCaptcha && (
              <div className="space-y-2">
                <div className="p-4 border-2 border-dashed border-muted-foreground/30 rounded text-center bg-muted/5">
                  <p className="text-sm text-muted-foreground mb-3">Too many login attempts</p>
                  <div className="p-3 bg-muted border border-border rounded text-xs text-muted-foreground">
                    [Captcha Placeholder]
                  </div>
                  <input
                    type="text"
                    placeholder="Enter captcha token (demo: type anything)"
                    value={captchaToken}
                    onChange={(e) => setCaptchaToken(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full mt-3 px-3 py-2 border border-border rounded bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                  />
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full px-4 py-2 bg-primary text-primary-foreground rounded font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {isSubmitting ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>

        {/* Demo Accounts Info */}
        <div className="border border-border rounded-lg p-4 bg-muted/5 space-y-3">
          <p className="text-sm font-medium text-foreground">Demo Accounts:</p>

          <div className="space-y-2 text-xs text-muted-foreground">
            <div className="p-2 bg-background border border-border rounded">
              <p className="font-semibold text-foreground mb-1">Super Admin</p>
              <div className="space-y-0.5">
                <p>
                  <strong>Email:</strong> super@cropnest.dev
                </p>
                <p>
                  <strong>Login ID:</strong> CN-000001
                </p>
                <p>
                  <strong>Password:</strong> SuperAdmin123!
                </p>
              </div>
            </div>

            <div className="p-2 bg-background border border-border rounded">
              <p className="font-semibold text-foreground mb-1">Admin</p>
              <div className="space-y-0.5">
                <p>
                  <strong>Email:</strong> admin@cropnest.dev
                </p>
                <p>
                  <strong>Login ID:</strong> CN-000002
                </p>
                <p>
                  <strong>Password:</strong> Admin123!
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground">
          CropNest Admin Panel • Demo Mode
        </p>
      </div>
    </div>
  );
}
