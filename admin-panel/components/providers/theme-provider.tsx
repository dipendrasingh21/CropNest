"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import {
  beginViewTransition,
  prefersReducedMotion,
  spawnRipple,
  supportsViewTransitions,
  type OriginPoint,
} from "@/lib/motion";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "cropnest-theme";

type ThemeContextValue = {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemePreference, origin?: OriginPoint) => void;
  toggleTheme: (origin?: OriginPoint) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredTheme(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") return stored;
  } catch {
    // Storage can be unavailable in private browsing; fall back to the OS setting.
  }
  return "system";
}

function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return preference;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");
  const transitionTimer = useRef<number | undefined>(undefined);

  const applyTheme = useCallback((next: ResolvedTheme, animate: boolean) => {
    const root = document.documentElement;
    if (animate) {
      root.classList.add("theme-switching");
      window.clearTimeout(transitionTimer.current);
      transitionTimer.current = window.setTimeout(
        () => root.classList.remove("theme-switching"),
        200,
      );
    } else {
      root.classList.remove("theme-switching");
    }
    root.classList.toggle("dark", next === "dark");
    root.style.colorScheme = next;
    setResolvedTheme(next);
  }, []);

  useEffect(() => {
    const stored = readStoredTheme();
    setThemeState(stored);
    applyTheme(resolveTheme(stored), false);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      if (readStoredTheme() === "system")
        applyTheme(media.matches ? "dark" : "light", !prefersReducedMotion());
    };
    media.addEventListener("change", onSystemChange);
    return () => {
      media.removeEventListener("change", onSystemChange);
      window.clearTimeout(transitionTimer.current);
    };
  }, [applyTheme]);

  const setTheme = useCallback(
    (next: ThemePreference, origin?: OriginPoint) => {
      const resolved = resolveTheme(next);
      const currentlyDark = document.documentElement.classList.contains("dark");
      const changed = (resolved === "dark") !== currentlyDark;
      setThemeState(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Preference simply won't persist; the session still switches.
      }
      if (!changed) {
        setResolvedTheme(resolved);
        return;
      }
      if (origin && !prefersReducedMotion() && supportsViewTransitions()) {
        // The View Transition snapshot spread replaces the colour crossfade, avoiding any double flash.
        beginViewTransition(() => {
          flushSync(() => applyTheme(resolved, false));
        }, origin);
        return;
      }
      if (origin) spawnRipple(origin, "theme");
      applyTheme(resolved, !prefersReducedMotion());
    },
    [applyTheme],
  );

  const toggleTheme = useCallback(
    (origin?: OriginPoint) => {
      const current = document.documentElement.classList.contains("dark") ? "dark" : "light";
      setTheme(current === "dark" ? "light" : "dark", origin);
    },
    [setTheme],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, resolvedTheme, setTheme, toggleTheme }),
    [theme, resolvedTheme, setTheme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
