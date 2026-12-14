"use client";

import { useRef, useState } from "react";
import { useOverlay } from "@/providers/OverlayProvider";
import styles from "./HeroPortrait.module.css";

interface HeroPortraitProps {
  hasPortraitAsset: boolean;
}

export function HeroPortrait({ hasPortraitAsset }: HeroPortraitProps) {
  const { openOverlay } = useOverlay();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [imageError, setImageError] = useState(false);

  const handleOpenAbilityCard = () => {
    openOverlay("ability-card", triggerRef.current);
  };

  return (
    <div className={styles.stage}>
      <div className={styles.backlight} aria-hidden="true" />

      {hasPortraitAsset && !imageError ? (
        <div
          className={styles.portraitWrap}
          onClick={handleOpenAbilityCard}
          role="presentation"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/portrait/hero-portrait.webp"
            alt="Monochrome editorial portrait of Jash"
            width={1086}
            height={1448}
            className={styles.portrait}
            onError={() => setImageError(true)}
          />
        </div>
      ) : (
        <div
          className={styles.missingPortrait}
          role="img"
          aria-label="Portrait asset pending: public/images/portrait/hero-portrait.png"
        >
          <span className={`mono ${styles.missingLabel}`}>PORTRAIT ASSET PENDING</span>
          <span className={`mono ${styles.missingPath}`}>
            public/images/portrait/hero-portrait.png
          </span>
        </div>
      )}

      <button
        ref={triggerRef}
        type="button"
        className={styles.abilityPill}
        onClick={handleOpenAbilityCard}
      >
        My ability card
      </button>
    </div>
  );
}
