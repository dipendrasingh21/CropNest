import type { PublicUserDto } from "@scs/shared-types";

export interface SessionData {
  user: PublicUserDto;
  accessToken: string;
  refreshToken: string;
}

const STORAGE_KEY = "scs-admin-session";

export function readStoredSession(): SessionData | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<SessionData>;
    if (!parsed.user || !parsed.accessToken || !parsed.refreshToken) {
      return null;
    }

    return parsed as SessionData;
  } catch {
    return null;
  }
}

export function writeStoredSession(session: SessionData): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearStoredSession(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

/**
 * Update both access and refresh tokens in the stored session without
 * changing the user object.
 */
export function rotateStoredTokens(accessToken: string, refreshToken: string): void {
  const current = readStoredSession();
  if (!current) return;
  writeStoredSession({ ...current, accessToken, refreshToken });
}
