"use client";

import { useRef, useState } from "react";
import { SITE_CONFIG } from "@/data/siteConfig";
import { useOverlay } from "@/providers/OverlayProvider";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { FlipCalendar } from "./FlipCalendar";
import { HeroPortrait } from "./HeroPortrait";
import { HeroStatusBar } from "./HeroStatusBar";
import styles from "./Hero.module.css";

interface HeroProps {
  hasPortraitAsset: boolean;
}

export function Hero({ hasPortraitAsset }: HeroProps) {
  const { openOverlay } = useOverlay();
  const { scrollToTarget } = useSmoothScroll();
  const contactTriggerRef = useRef<HTMLButtonElement>(null);
  const [activeRole, setActiveRole] = useState<string>(SITE_CONFIG.calendarRoles[0]);

  return (
    <section id="home" className={styles.hero} aria-labelledby="hero-heading">
      <div className={`shell ${styles.grid}`}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>
            <span className={styles.dot} aria-hidden="true" />
            <span>{SITE_CONFIG.identity}</span>
          </p>

          <h1 id="hero-heading" className={styles.headline}>
            <span className={styles.headlinePrimary}>Hi, I&apos;m {SITE_CONFIG.name}.</span>
            <span className={styles.headlineMuted}>I am a</span>
            <span className="sr-only"> {activeRole}</span>
            <FlipCalendar
              roles={SITE_CONFIG.calendarRoles}
              onRoleChange={(role) => setActiveRole(role)}
            />
          </h1>

          <div className={styles.ctaRow}>
            <button
              ref={contactTriggerRef}
              type="button"
              className={styles.pillDark}
              onClick={() => openOverlay("contact", contactTriggerRef.current)}
            >
              <span>Get in touch</span>
              <span className={styles.pillBadge} aria-hidden="true">
                →
              </span>
            </button>

            <button
              type="button"
              className={styles.pillOutline}
              onClick={() => scrollToTarget("#works")}
            >
              Explore my work
            </button>
          </div>
        </div>

        <HeroPortrait hasPortraitAsset={hasPortraitAsset} />
      </div>

      <HeroStatusBar />
    </section>
  );
}
