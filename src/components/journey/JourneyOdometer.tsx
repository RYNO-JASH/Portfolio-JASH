"use client";

import {
  formatOdometerDigits,
  formatOdometerString,
  type OdometerMode,
} from "@/lib/journey/odometer";
import { useTheme } from "@/providers/ThemeProvider";
import { OdometerDigit } from "./OdometerDigit";
import styles from "./JourneyOdometer.module.css";

interface JourneyOdometerProps {
  mode: OdometerMode;
  value: number;
  compact?: boolean;
  accessibleLabel?: string;
}

export function JourneyOdometer({
  mode,
  value,
  compact = false,
  accessibleLabel,
}: JourneyOdometerProps) {
  const { reducedMotion } = useTheme();
  const digits = formatOdometerDigits(value, mode);
  const committed = formatOdometerString(value, mode);

  return (
    <div
      className={styles.odometerShell}
      data-odometer-root="true"
      data-odometer-mode={mode}
      data-odometer-committed={committed}
      data-compact={compact ? "true" : "false"}
    >
      <span className={styles.srOnly}>
        {accessibleLabel ??
          (mode === "chapter" ? `Chapter ${committed}` : `Year ${committed}`)}
      </span>

      <div className={styles.brassPins} aria-hidden="true">
        <span className={styles.brassPin} />
        <span className={styles.brassPin} />
      </div>

      {digits.map((digit, idx) => (
        <OdometerDigit
          key={idx}
          digit={digit}
          slotIndex={idx}
          reducedMotion={reducedMotion}
        />
      ))}

      <div className={styles.brassPins} aria-hidden="true">
        <span className={styles.brassPin} />
        <span className={styles.brassPin} />
      </div>
    </div>
  );
}
