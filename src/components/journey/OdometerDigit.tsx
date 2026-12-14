"use client";

import { useEffect, useRef, useState } from "react";
import type { TransitionEvent as ReactTransitionEvent, CSSProperties } from "react";
import {
  ODOMETER_FALLBACK_BUFFER_MS,
  ODOMETER_TRANSITION_MS,
} from "@/lib/journey/odometer";
import styles from "./JourneyOdometer.module.css";

interface OdometerDigitProps {
  digit: number;
  slotIndex: number;
  reducedMotion: boolean;
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export function OdometerDigit({
  digit,
  slotIndex,
  reducedMotion,
}: OdometerDigitProps) {
  const prevDigitRef = useRef<number>(digit);
  const timerRef = useRef<number | null>(null);
  const [isRolling, setIsRolling] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      prevDigitRef.current = digit;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const raf = window.requestAnimationFrame(() => setIsRolling(false));
      return () => window.cancelAnimationFrame(raf);
    }

    if (prevDigitRef.current !== digit) {
      prevDigitRef.current = digit;
      const raf = window.requestAnimationFrame(() => setIsRolling(true));
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setIsRolling(false);
      }, ODOMETER_TRANSITION_MS + ODOMETER_FALLBACK_BUFFER_MS);
      return () => {
        window.cancelAnimationFrame(raf);
      };
    }
    return undefined;
  }, [digit, reducedMotion]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleTransitionEnd = (event: ReactTransitionEvent<HTMLDivElement>) => {
    if (event.propertyName !== "transform") return;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsRolling(false);
  };

  return (
    <div
      className={styles.digitWindow}
      aria-hidden="true"
      data-odometer-slot={slotIndex}
      data-digit-value={digit}
      data-digit-rolling={isRolling ? "true" : "false"}
    >
      <div
        className={styles.digitStrip}
        style={{ "--digit-index": digit } as CSSProperties}
        onTransitionEnd={handleTransitionEnd}
        data-odometer-strip={slotIndex}
      >
        {DIGITS.map((num) => (
          <span key={num} className={styles.digitCell}>
            {num}
          </span>
        ))}
      </div>
    </div>
  );
}
