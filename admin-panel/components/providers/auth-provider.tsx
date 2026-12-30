"use client";

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { useAuth as useAuthHook, type AdminPermission, type DemoUser } from "@/lib/auth";

export type AuthState = "loading" | "logged-in" | "logged-out";

interface AuthContextType {
  state: AuthState;
  user: DemoUser | null;
  error: string | null;
  login: (identifier: string, password: string, captchaToken?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  hasPermission: (permission: AdminPermission) => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const auth = useAuthHook();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    auth.restoreSession();
    setMounted(true);
  }, [auth.restoreSession]);

  const state: AuthState = !mounted ? "loading" : auth.isAuthenticated ? "logged-in" : "logged-out";

  const contextLogout = useCallback(async () => {
    auth.logout();
  }, [auth.logout]);

  const contextLogin = useCallback(
    async (identifier: string, password: string, captchaToken?: string) => {
      return auth.login(identifier, password, captchaToken);
    },
    [auth.login],
  );

  const value: AuthContextType = {
    state,
    user: auth.user ?? null,
    error: auth.error,
    login: contextLogin,
    logout: contextLogout,
    hasPermission: auth.hasPermission,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthContext must be used inside AuthProvider");
  }
  return context;
}
