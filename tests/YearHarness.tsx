"use client";

import { useState } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@/providers/ThemeProvider";
import "@/styles/globals.css";
import { JourneyOdometer } from "@/components/journey/JourneyOdometer";

const DEV_YEAR_ODOMETER_FIXTURES = [2023, 2024, 2025, 2026].map((year) => ({
  id: String(year),
  year,
}));

/**
 * Isolated development-only fixture for verifying 4-digit Year Mode in JourneyOdometer.
 * Not linked from public portfolio navigation and never uses real personal dates.
 */
export default function OdometerYearFixturePage() {
  const [index, setIndex] = useState(0);
  const current =
    DEV_YEAR_ODOMETER_FIXTURES[index] ?? DEV_YEAR_ODOMETER_FIXTURES[0]!;

  return (
    <main
      className="shell"
      style={{ paddingBlock: "6rem", display: "grid", gap: "1.5rem" }}
      data-year-fixture="true"
    >
      <p
        className="mono"
        style={{ fontSize: "0.75rem", color: "var(--muted)" }}
      >
        SYNTHETIC DEVELOPMENT FIXTURE — ISOLATED 4-DIGIT YEAR MODE HARNESS
      </p>
      <h1 style={{ margin: 0, fontSize: "1.75rem" }}>
        Journey Odometer · Year Mode Verification
      </h1>
      <div>
        <JourneyOdometer
          mode="year"
          value={current.year}
          accessibleLabel={`Synthetic fixture year ${current.year}`}
        />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
        {DEV_YEAR_ODOMETER_FIXTURES.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            data-fixture-year={item.year}
            onClick={() => setIndex(idx)}
            style={{
              minHeight: "44px",
              padding: "0.5rem 1rem",
              borderRadius: "999px",
              border: "var(--border-hairline)",
              backgroundColor: idx === index ? "var(--fg)" : "var(--panel)",
              color: idx === index ? "var(--bg)" : "var(--fg)",
              cursor: "pointer",
            }}
          >
            {item.year}
          </button>
        ))}
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <OdometerYearFixturePage />
  </ThemeProvider>,
);
