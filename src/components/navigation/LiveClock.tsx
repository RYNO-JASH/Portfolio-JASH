"use client";

import { useEffect, useState } from "react";
import { SITE_CONFIG } from "@/data/siteConfig";
import styles from "./LiveClock.module.css";

interface ClockSnapshot {
  time: string;
  date: string;
}

function formatClock(timezone: string): ClockSnapshot {
  const now = new Date();
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(now)
    .replace(/\s+/g, "")
    .toLowerCase();

  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);

  return { time, date };
}

interface LiveClockProps {
  variant?: "pill" | "inline";
  showDate?: boolean;
}

export function LiveClock({ variant = "pill", showDate = true }: LiveClockProps) {
  const [snapshot, setSnapshot] = useState<ClockSnapshot | null>(null);

  useEffect(() => {
    const update = () => {
      const next = formatClock(SITE_CONFIG.timezone);
      setSnapshot((prev) =>
        prev && prev.time === next.time && prev.date === next.date ? prev : next,
      );
    };

    update();
    const timer = window.setInterval(update, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  if (variant === "inline") {
    return (
      <span className={`mono ${styles.inline}`}>
        LOCAL TIME — {snapshot ? snapshot.time.toUpperCase() : "--:--"}
      </span>
    );
  }

  return (
    <div className={styles.pill} aria-label="Local time">
      <span className={styles.label}>Local time</span>
      <span className={`mono ${styles.time}`}>{snapshot ? snapshot.time : "--:--"}</span>
      {showDate && (
        <span className={styles.dateSegment}>
          <span aria-hidden="true">·</span>
          <span>{snapshot ? snapshot.date : ""}</span>
        </span>
      )}
    </div>
  );
}
