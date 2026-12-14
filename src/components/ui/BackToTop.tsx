"use client";

import { useEffect, useState } from "react";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import styles from "./BackToTop.module.css";

const RADIUS = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function BackToTop() {
  const { isLocked, scrollToTop } = useSmoothScroll();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const scrollY = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
      setProgress(ratio);
      setVisible(scrollY > 180);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const show = visible && !isLocked;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <button
      type="button"
      className={`${styles.button} ${show ? styles.show : ""}`}
      onClick={scrollToTop}
      aria-label="Back to top"
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
    >
      <svg
        className={styles.ring}
        width="52"
        height="52"
        viewBox="0 0 52 52"
        aria-hidden="true"
      >
        <circle
          className={styles.track}
          cx="26"
          cy="26"
          r={RADIUS}
          fill="none"
          strokeWidth="2"
        />
        <circle
          className={styles.progress}
          cx="26"
          cy="26"
          r={RADIUS}
          fill="none"
          strokeWidth="2"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
        />
      </svg>
      <span className={styles.arrow} aria-hidden="true">
        ↑
      </span>
    </button>
  );
}
