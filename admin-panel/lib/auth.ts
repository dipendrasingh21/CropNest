/**
 * ⚠️  DEMO ONLY - DO NOT DEPLOY TO PRODUCTION
 *
 * This file contains demo authentication and cannot run in production builds.
 * All auth logic is centralized here for easy replacement with real API calls.
 */

"use client";

import { useCallback, useState } from "react";

export type UserRole = "SUPER_ADMIN" | "ADMIN";

export interface DemoUser {
  id: string;
  loginId: string;
  username: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  permissions: AdminPermission[];
}

export type AdminPermission =
  | "FULL_CONTROL"
  | "USER_MANAGEMENT"
  | "DATA_REQUEST_MANAGEMENT"
  | "COMMISSION_CONFIG"
  | "ROLE_ASSIGNMENT"
  | "DISPUTE_MANAGEMENT"
  | "ORDER_HANDOFF"
  | "TRANSPORT_MANAGEMENT"
  | "ESCROW_MANAGEMENT"
  | "PAYOUT_APPROVAL"
  | "MARKET_PRICE_SYNC"
  | "VERIFICATION_REVIEW"
  | "IOT_MONITORING"
  | "TICKET_MANAGEMENT"
  | "AUDIT_LOG_VIEW"
  | "CONFIGURATION";

/**
 * Role-to-permissions mapping
 * Keep this in one place for easy management
 */
export const ROLE_PERMISSIONS: Record<UserRole, AdminPermission[]> = {
  SUPER_ADMIN: [
    "FULL_CONTROL",
    "USER_MANAGEMENT",
    "DATA_REQUEST_MANAGEMENT",
    "COMMISSION_CONFIG",
    "ROLE_ASSIGNMENT",
    "DISPUTE_MANAGEMENT",
    "ORDER_HANDOFF",
    "TRANSPORT_MANAGEMENT",
    "ESCROW_MANAGEMENT",
    "PAYOUT_APPROVAL",
    "MARKET_PRICE_SYNC",
    "VERIFICATION_REVIEW",
    "IOT_MONITORING",
    "TICKET_MANAGEMENT",
    "AUDIT_LOG_VIEW",
    "CONFIGURATION",
  ],
  ADMIN: [
    "USER_MANAGEMENT",
    "DISPUTE_MANAGEMENT",
    "ORDER_HANDOFF",
    "VERIFICATION_REVIEW",
    "TICKET_MANAGEMENT",
    "AUDIT_LOG_VIEW",
  ],
};

/**
 * Demo accounts - DEMO ONLY
 * Role is a property of the account, never from user input
 */
const DEMO_ACCOUNTS: DemoUser[] = [
  {
    id: "user-001",
    loginId: "CN-000001",
    username: "super_admin",
    email: "super@cropnest.dev",
    password: "SuperAdmin123!",
    name: "Super Admin",
    role: "SUPER_ADMIN",
    permissions: ROLE_PERMISSIONS.SUPER_ADMIN,
  },
  {
    id: "user-002",
    loginId: "CN-000002",
    username: "admin_user",
    email: "admin@cropnest.dev",
    password: "Admin123!",
    name: "Admin User",
    role: "ADMIN",
    permissions: ROLE_PERMISSIONS.ADMIN,
  },
];

export interface AuthSession {
  user: DemoUser;
  token: string;
}

interface StoredAuthSession {
  userId: string;
  token: string;
}

/**
 * Failed login tracking
 * Per identifier, with TTL of 1 hour
 * In-memory storage (simulated server tracking)
 * Note: This is client-side simulated tracking, not actual server-side
 */
interface LoginAttempt {
  count: number;
  timestamp: number;
}

const loginAttempts = new Map<string, LoginAttempt>();
const ATTEMPT_TTL = 3600000; // 1 hour
const MAX_ATTEMPTS = 3;

/**
 * Get or create login attempt record
 */
function getLoginAttempt(identifier: string): LoginAttempt {
  const existing = loginAttempts.get(identifier);
  if (existing) {
    // Check if expired
    if (Date.now() - existing.timestamp > ATTEMPT_TTL) {
      loginAttempts.delete(identifier);
      return { count: 0, timestamp: Date.now() };
    }
    return existing;
  }
  return { count: 0, timestamp: Date.now() };
}

/**
 * Increment login attempt
 */
function recordFailedAttempt(identifier: string): void {
  const attempt = getLoginAttempt(identifier);
  attempt.count += 1;
  attempt.timestamp = Date.now();
  loginAttempts.set(identifier, attempt);
}

/**
 * Clear login attempts on success
 */
function clearAttempts(identifier: string): void {
  loginAttempts.delete(identifier);
}

export interface LoginResult {
  success: boolean;
  user?: DemoUser;
  token?: string;
  error?: string;
  captchaRequired?: boolean;
}

/**
 * Demo login - client-side simulation
 * Tracks failed attempts per identifier in memory
 * Same error message for security (no user enumeration)
 */
export function demoLogin(
  identifier: string,
  password: string,
  captchaToken?: string,
): LoginResult {
  // Block demo login in production
  if (process.env.NODE_ENV === "production") {
    return { success: false, error: "Demo auth not available" };
  }

  if (!identifier || !password) {
    return { success: false, error: "Invalid credentials" };
  }

  const attempt = getLoginAttempt(identifier);

  // Check if captcha is required
  if (attempt.count >= MAX_ATTEMPTS) {
    if (!captchaToken) {
      return { success: false, captchaRequired: true, error: "Captcha verification required" };
    }
    // In demo, we don't actually verify captcha - just accept it
    // In production, verify against Cloudflare Turnstile
  }

  // Find user by any identifier (email, phone, username, loginId)
  const user = DEMO_ACCOUNTS.find(
    (u) =>
      u.email.toLowerCase() === identifier.toLowerCase() ||
      u.username.toLowerCase() === identifier.toLowerCase() ||
      u.loginId === identifier,
  );

  // Always return same error (security)
  if (!user || user.password !== password) {
    recordFailedAttempt(identifier);
    return { success: false, error: "Invalid credentials" };
  }

  // Success - clear attempts
  clearAttempts(identifier);

  // Generate demo token
  const token = btoa(JSON.stringify({ userId: user.id, role: user.role }));

  return {
    success: true,
    user,
    token,
  };
}

/**
 * React hook for auth state management
 */
export function useAuth() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(async (identifier: string, password: string, captchaToken?: string) => {
    // Check if demo auth is enabled (not in production)
    if (process.env.NODE_ENV === "production") {
      setError("Demo auth is disabled in production");
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      // Simulate network delay
      await new Promise((resolve) => setTimeout(resolve, 300));

      const result = demoLogin(identifier, password, captchaToken);

      if (result.success && result.user && result.token) {
        localStorage.setItem(
          "auth-session",
          JSON.stringify({
            userId: result.user.id,
            token: result.token,
          } satisfies StoredAuthSession),
        );
        setSession({ user: result.user, token: result.token });
        return true;
      }

      setError(result.error || "Login failed");
      return false;
    } catch (err) {
      const message = err instanceof Error ? err.message : "An error occurred";
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setSession(null);
    setError(null);
    localStorage.removeItem("auth-session");
  }, []);

  const restoreSession = useCallback(() => {
    // Block demo session in production
    if (process.env.NODE_ENV === "production") {
      localStorage.removeItem("auth-session");
      return;
    }

    if (typeof window === "undefined") return;

    try {
      const stored = localStorage.getItem("auth-session");
      if (stored) {
        const data = JSON.parse(stored) as StoredAuthSession;
        const user = DEMO_ACCOUNTS.find((account) => account.id === data.userId);
        const expectedToken = user
          ? btoa(JSON.stringify({ userId: user.id, role: user.role }))
          : "";

        if (user && data.token === expectedToken) {
          setSession({ user, token: data.token });
        } else {
          localStorage.removeItem("auth-session");
        }
      }
    } catch (err) {
      localStorage.removeItem("auth-session");
    }
  }, []);

  const hasPermission = useCallback(
    (permission: AdminPermission): boolean => {
      if (!session?.user) return false;
      return session.user.permissions.includes(permission);
    },
    [session?.user],
  );

  const checkCanAccess = useCallback(
    (requiredPermissions: AdminPermission[]): boolean => {
      if (!session?.user) return false;

      // SUPER_ADMIN can access everything
      if (session.user.role === "SUPER_ADMIN") return true;

      // Check if user has any of the required permissions
      return requiredPermissions.some((perm) => session.user.permissions.includes(perm));
    },
    [session?.user],
  );

  return {
    session,
    user: session?.user,
    isAuthenticated: !!session,
    loading,
    error,
    login,
    logout,
    restoreSession,
    hasPermission,
    checkCanAccess,
  };
}
