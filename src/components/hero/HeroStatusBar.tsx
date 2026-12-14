"use client";

import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import styles from "./HeroStatusBar.module.css";

export function HeroStatusBar() {
  const { scrollToTarget } = useSmoothScroll();

  return (
    <div className={styles.bar}>
      <div className={`shell ${styles.inner}`}>
        <span className={`mono ${styles.item}`}>AI · SOFTWARE · ENGINEERING</span>
        <span className={`mono ${styles.item} ${styles.secondary}`}>
          BUILDING &amp; EXPLORING
        </span>
        <button
          type="button"
          className={`mono ${styles.scrollBtn}`}
          onClick={() => scrollToTarget("#works")}
        >
          SCROLL TO EXPLORE ↓
        </button>
      </div>
    </div>
  );
}
