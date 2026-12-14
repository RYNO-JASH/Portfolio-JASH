"use client";

import type { RefObject } from "react";
import styles from "./JourneyTimeline.module.css";

interface JourneyRewindProps {
  discRef: RefObject<SVGGElement | null>;
  onRewind: () => void;
}

const DIAL_TICKS = [0, 45, 90, 135, 180, 225, 270, 315];

export function JourneyRewind({ discRef, onRewind }: JourneyRewindProps) {
  return (
    <button
      type="button"
      className={styles.rewindBtn}
      onClick={onRewind}
      aria-label="Return to start of journey"
      title="Return to start of journey"
      data-journey-rewind="true"
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="16"
          cy="16"
          r="14"
          stroke="currentColor"
          strokeOpacity="0.28"
          strokeWidth="1"
        />
        <g ref={discRef} className={styles.rewindDisc} data-rewind-disc="true">
          {DIAL_TICKS.map((deg) => (
            <line
              key={deg}
              x1="16"
              y1="3.5"
              x2="16"
              y2="5.8"
              stroke="currentColor"
              strokeOpacity="0.45"
              strokeWidth="1"
              transform={`rotate(${deg} 16 16)`}
            />
          ))}
          <path
            d="M11.5 13.5 A 5.5 5.5 0 1 1 12 19.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M10.5 11.2 L11.4 14.3 L14.4 13.4"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </button>
  );
}
