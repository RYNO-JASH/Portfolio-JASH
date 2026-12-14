import type { RefObject } from "react";
import styles from "./JourneyTimeline.module.css";

interface JourneyClockVisualProps {
  ringRef: RefObject<SVGGElement | null>;
}

const MAJOR_TICKS = Array.from({ length: 12 }, (_, i) => i * 30);
const MINOR_TICKS = Array.from({ length: 48 }, (_, i) => i * 7.5);

export function JourneyClockVisual({ ringRef }: JourneyClockVisualProps) {
  return (
    <svg
      className={styles.clockDialSvg}
      viewBox="0 0 360 360"
      fill="none"
      aria-hidden="true"
      data-journey-clock-visual="true"
    >
      <circle
        cx="180"
        cy="180"
        r="168"
        stroke="currentColor"
        strokeOpacity="0.1"
        strokeWidth="1"
      />
      <circle
        cx="180"
        cy="180"
        r="134"
        stroke="currentColor"
        strokeOpacity="0.08"
        strokeDasharray="3 5"
        strokeWidth="1"
      />
      <circle
        cx="180"
        cy="180"
        r="96"
        stroke="currentColor"
        strokeOpacity="0.07"
        strokeWidth="1"
      />

      <g ref={ringRef} className={styles.clockDialRing}>
        {MAJOR_TICKS.map((deg) => (
          <line
            key={`maj-${deg}`}
            x1="180"
            y1="14"
            x2="180"
            y2="28"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="1.25"
            transform={`rotate(${deg} 180 180)`}
          />
        ))}
        {MINOR_TICKS.map((deg) => (
          <line
            key={`min-${deg}`}
            x1="180"
            y1="42"
            x2="180"
            y2="49"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeWidth="0.9"
            transform={`rotate(${deg} 180 180)`}
          />
        ))}
      </g>
    </svg>
  );
}
