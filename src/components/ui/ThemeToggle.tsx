"use client";

import { useTheme } from "@/providers/ThemeProvider";
import styles from "./ThemeToggle.module.css";

export function ThemeToggle() {
  const { mode, mounted, toggleMode } = useTheme();
  const isDark = mounted && mode === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Toggle light and dark theme"
      className={styles.toggle}
      onClick={toggleMode}
    >
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.label}>
        {mounted ? (isDark ? "Dark mode" : "Light mode") : "Theme"}
      </span>
      <span className={`mono ${styles.hint}`} aria-hidden="true">
        DEV
      </span>
    </button>
  );
}
