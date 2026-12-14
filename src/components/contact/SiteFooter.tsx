"use client";

import { SITE_CONFIG } from "@/data/siteConfig";
import { contactDelivery } from "@/data/contactSteps";
import { useOverlay } from "@/providers/OverlayProvider";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  const { openOverlay } = useOverlay();

  return (
    <footer className={styles.footer} aria-labelledby="site-footer-title">
      <div className={styles.content}>
        <p className={styles.eyebrow}>
          <span className={styles.dot} aria-hidden="true" />
          Opportunities &amp; collaboration
        </p>
        <h2 id="site-footer-title" className={styles.headline}>
          <span className={styles.headlinePrimary}>Have something in mind?</span>
          <br />
          <span className={styles.headlineMuted}>Let&apos;s build it together.</span>
        </h2>
        <p className={styles.lead}>{SITE_CONFIG.positioning}</p>
        <div className={styles.ctaRow}>
          <button
            type="button"
            className={styles.ctaPrimary}
            onClick={(event) => openOverlay("contact", event.currentTarget)}
          >
            Start an enquiry
            <span className={styles.ctaBadge} aria-hidden="true">
              →
            </span>
          </button>
          <a className={styles.ctaOutline} href="/home#works">
            Explore my work
          </a>
        </div>

        <div className={styles.index}>
          <div className={styles.col}>
            <span className={styles.colLabel}>Disciplines</span>
            <div className={styles.colLinks}>
              <a href="/ai-ml">AI &amp; ML</a>
              <a href="/full-stack">Full Stack</a>
              <a href="/automation-systems">Automation</a>
              <a href="/hardware-engineering">Hardware</a>
              <a href="/experimental-lab">Experimental Lab</a>
            </div>
          </div>

          <div className={styles.col}>
            <span className={styles.colLabel}>Navigate</span>
            <nav aria-label="Footer" className={styles.colLinks}>
              <a href="/home">Home</a>
              <a href="/home#works">Disciplines</a>
              <a href="/home#about">Journey</a>
              <button
                type="button"
                onClick={(event) => openOverlay("ability-card", event.currentTarget)}
              >
                Ability card
              </button>
              {contactDelivery.profiles.map((profile) => (
                <a key={profile.url} href={profile.url}>
                  {profile.label}
                </a>
              ))}
            </nav>
          </div>

          <div className={styles.col}>
            <span className={styles.colLabel}>Identity</span>
            <div className={styles.colMeta}>
              <strong>Jash</strong>
              <p>AI + Full Stack Developer</p>
            </div>
          </div>
        </div>

        <div className={styles.bottom}>
          <small>© Jash</small>
          <a className={styles.backLink} href="/home">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
