import { create } from "zustand";
import type { PublicUserDto } from "@scs/shared-types";
import { clearMobileSession, persistMobileSession } from "../auth/session-storage";

export interface AuthSessionState {
  accessToken: string;
  refreshToken: string;
  user: PublicUserDto;
}

export interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: PublicUserDto | null;
  isAuthenticated: boolean;
  setSession: (session: AuthSessionState) => Promise<void>;
  restoreSession: (session: AuthSessionState) => void;
  setAccessToken: (accessToken: string) => void;
  setUser: (user: PublicUserDto | null) => void;
  clearSession: () => void;
}

const initialAuthState = {
  accessToken: null,
  refreshToken: null,
  user: null,
  isAuthenticated: false,
} satisfies Pick<AuthState, "accessToken" | "refreshToken" | "user" | "isAuthenticated">;

export const useAuthStore = create<AuthState>((set) => ({
  ...initialAuthState,
  setSession: async (session) => {
    set({ ...session, isAuthenticated: true });
    try {
      await persistMobileSession(session);
    } catch (error) {
      set(initialAuthState);
      try {
        await clearMobileSession();
      } catch (cleanupError) {
        console.error("[MobileAuth] Failed to clear a partially saved session", cleanupError);
      }
      throw error;
    }
  },
  restoreSession: (session) => set({ ...session, isAuthenticated: true }),
  setAccessToken: (accessToken) => set({ accessToken }),
  setUser: (user) => set({ user }),
  clearSession: () => {
    set(initialAuthState);
    void clearMobileSession().catch((error: unknown) => {
      console.error("[MobileAuth] Failed to clear the saved session", error);
    });
  },
}));

export function getAccessToken(): string | null {
  return useAuthStore.getState().accessToken;
}

export function getRefreshToken(): string | null {
  return useAuthStore.getState().refreshToken;
}
