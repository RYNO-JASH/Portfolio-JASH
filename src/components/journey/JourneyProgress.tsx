import type { RefObject } from "react";
import styles from "./JourneyTimeline.module.css";

interface JourneyProgressProps {
  spineFillRef: RefObject<HTMLDivElement | null>;
  activeIndex: number;
  total: number;
}

export function JourneyProgress({
  spineFillRef,
  activeIndex,
  total,
}: JourneyProgressProps) {
  const markers = Array.from({ length: total }, (_, idx) => idx);

  return (
    <div className={styles.spineTrack} aria-hidden="true" data-journey-spine="true">
      <div
        ref={spineFillRef}
        className={styles.spineFill}
        data-journey-spine-fill="true"
      />
      <div className={styles.spineMarkers}>
        {markers.map((idx) => (
          <span
            key={idx}
            className={styles.spineMarker}
            data-marker-active={idx === activeIndex ? "true" : "false"}
          />
        ))}
      </div>
    </div>
  );
}
