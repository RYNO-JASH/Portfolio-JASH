"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { THEME_STORAGE_KEY, type ThemeMode } from "@/lib/theme";

export type { ThemeMode };
export { THEME_STORAGE_KEY };
const THEME_CHANGE_EVENT = "jash-theme-change";

interface ThemeContextValue {
  mode: ThemeMode;
  mounted: boolean;
  reducedMotion: boolean;
  setMode: (next: ThemeMode) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

// Synchronous source of truth for desired theme
let desiredThemeMode: ThemeMode | null = null;

function readInitialThemeFromEnvironment(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "dark" || stored === "light") {
      return stored;
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }

  const rootMode = document.documentElement.dataset.mode;
  if (rootMode === "dark" || rootMode === "light") {
    return rootMode;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyThemeToRoot(mode: ThemeMode): void {
  const root = document.documentElement;
  root.dataset.mode = mode;
  root.style.colorScheme = mode;
}

function subscribeMounted(): () => void {
  return () => {};
}

function subscribeTheme(onStoreChange: () => void): () => void {
  const colorQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const handleSystemChange = (event: MediaQueryListEvent) => {
    try {
      if (window.localStorage.getItem(THEME_STORAGE_KEY)) return;
    } catch {
      // Ignore storage read errors in restricted environments
    }
    const next: ThemeMode = event.matches ? "dark" : "light";
    desiredThemeMode = next;
    applyThemeToRoot(next);
    onStoreChange();
  };

  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);
  colorQuery.addEventListener("change", handleSystemChange);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
    colorQuery.removeEventListener("change", handleSystemChange);
  };
}

function getThemeSnapshot(): ThemeMode {
  if (desiredThemeMode !== null) {
    return desiredThemeMode;
  }
  desiredThemeMode = readInitialThemeFromEnvironment();
  return desiredThemeMode;
}

function subscribeReducedMotion(onStoreChange: () => void): () => void {
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  motionQuery.addEventListener("change", onStoreChange);
  return () => {
    motionQuery.removeEventListener("change", onStoreChange);
  };
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const mounted = useSyncExternalStore(
    subscribeMounted,
    () => true,
    () => false,
  );
  const mode = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    () => "light" as ThemeMode,
  );
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reducedMotion ? "true" : "false";
  }, [reducedMotion]);

  useEffect(() => {
    applyThemeToRoot(mode);
  }, [mode]);

  const setMode = useCallback((next: ThemeMode) => {
    desiredThemeMode = next;

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors in restricted environments
    }

    applyThemeToRoot(next);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }, []);

  const toggleMode = useCallback(() => {
    const current = getThemeSnapshot();
    setMode(current === "dark" ? "light" : "dark");
  }, [setMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      mounted,
      reducedMotion,
      setMode,
      toggleMode,
    }),
    [mode, mounted, reducedMotion, setMode, toggleMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
