"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/providers/ThemeProvider";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { useOverlay } from "@/providers/OverlayProvider";
import { DesktopNavigation } from "./DesktopNavigation";
import { LiveClock } from "./LiveClock";
import styles from "./SiteHeader.module.css";

export function SiteHeader() {
  const { reducedMotion } = useTheme();
  const { isLocked } = useSmoothScroll();
  const { activeOverlay, openOverlay } = useOverlay();
  const [isStuck, setIsStuck] = useState(false);
  const [isAway, setIsAway] = useState(false);
  const [isFocusWithin, setIsFocusWithin] = useState(false);

  const lastScrollYRef = useRef(0);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    lastScrollYRef.current = window.scrollY;

    const handleScroll = () => {
      const y = window.scrollY;
      const prev = lastScrollYRef.current;
      const delta = y - prev;

      setIsStuck(y > 24);

      if (reducedMotion || isLocked || isFocusWithin || y <= 96) {
        setIsAway(false);
      } else if (delta > 8) {
        setIsAway(true);
      } else if (delta < -4) {
        setIsAway(false);
      }

      lastScrollYRef.current = y;
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isFocusWithin, isLocked, reducedMotion]);

  const headerClass = [
    styles.header,
    isStuck ? styles.stuck : "",
    isAway && !isFocusWithin && !isLocked ? styles.away : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <header
      className={headerClass}
      onFocusCapture={() => setIsFocusWithin(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsFocusWithin(false);
        }
      }}
    >
      <div className={`shell ${styles.inner}`}>
        <div className={styles.leftGroup}>
          <button
            ref={menuTriggerRef}
            type="button"
            className={styles.menuButton}
            aria-haspopup="dialog"
            aria-expanded={activeOverlay === "menu"}
            aria-label="Open navigation menu"
            onClick={() => openOverlay("menu", menuTriggerRef.current)}
          >
            <span aria-hidden="true" className={styles.menuIcon}>
              ≡
            </span>
            <span className={styles.menuText}>MENU</span>
          </button>

          <DesktopNavigation onOpenContact={() => openOverlay("contact")} />
        </div>

        <div className={styles.rightGroup}>
          <LiveClock />
        </div>
      </div>
    </header>
  );
}
