import Link from "next/link";
import { SITE_CONFIG } from "@/data/siteConfig";
import { DISCIPLINE_DOORS } from "@/data/doors";
import { ABILITY_CARD_DATA } from "@/data/abilityCard";
import { PUBLIC_JOURNEY_CHAPTERS } from "@/data/timeline";
import styles from "./FoundationPreview.module.css";

const CORE_SWATCHES = [
  { name: "Background", token: "--background", light: "#E8E4E0", dark: "#1A1818" },
  { name: "Foreground", token: "--foreground", light: "#1A1818", dark: "#E8E4E0" },
  { name: "Muted", token: "--muted", light: "#857878", dark: "#9B8F8F" },
  { name: "Surface", token: "--surface", light: "#DED8D4", dark: "#252121" },
  { name: "Secondary", token: "--surface-2", light: "#D3CBC8", dark: "#302A2A" },
  { name: "Panel", token: "--panel", light: "#F0ECE9", dark: "#221F1F" },
  { name: "Border", token: "--line", light: "#D5CDCA", dark: "rgba(196,176,176,0.16)" },
] as const;

export function FoundationPreview() {
  return (
    <div className={styles.page}>
      <main className="shell">
        <section id="home" className={styles.section} aria-labelledby="identity-heading">
          <p className={`mono ${styles.eyebrow}`}>• {SITE_CONFIG.identity}</p>
          <h1 id="identity-heading" className={styles.displayHeading}>
            {SITE_CONFIG.name}
          </h1>
          <p className={styles.lead}>{SITE_CONFIG.positioning}</p>

          <div className={styles.roleStrip} aria-label="Planned flip-calendar roles">
            {SITE_CONFIG.calendarRoles.map((role, index) => (
              <span key={role} className={styles.roleChip}>
                <span className="mono">0{index + 1}</span>
                <span>{role}</span>
              </span>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="typography-heading">
          <div className={styles.sectionHeader}>
            <p className={`mono ${styles.eyebrow}`}>01 · TYPOGRAPHY & SHELL</p>
            <h2 id="typography-heading" className={styles.sectionTitle}>
              Onest Variable & Monospace System
            </h2>
          </div>

          <div className={styles.typeGrid}>
            <div className={styles.panelCard}>
              <span className={`mono ${styles.tokenLabel}`}>DISPLAY / -0.035EM</span>
              <p className={styles.sampleDisplay}>Warm architectural clarity.</p>
            </div>
            <div className={styles.panelCard}>
              <span className={`mono ${styles.tokenLabel}`}>BODY / 1REM / 1.5</span>
              <p className={styles.sampleBody}>
                Reusable <code>.shell</code> container capped at <code>88rem</code> with responsive
                horizontal padding across 320px, 390px, 768px, 1024px, 1280px, and 1440px.
              </p>
            </div>
            <div className={styles.panelCard}>
              <span className={`mono ${styles.tokenLabel}`}>MONO / TABULAR-NUMS</span>
              <p className={`mono ${styles.sampleMono}`}>01 / 05 · AI + FULL STACK · 2026</p>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="tokens-heading">
          <div className={styles.sectionHeader}>
            <p className={`mono ${styles.eyebrow}`}>02 · DESIGN TOKENS</p>
            <h2 id="tokens-heading" className={styles.sectionTitle}>
              Core Palette & Architectural Doors
            </h2>
          </div>

          <div className={styles.swatchGrid}>
            {CORE_SWATCHES.map((swatch) => (
              <div key={swatch.token} className={styles.swatchCard}>
                <div
                  className={styles.swatchColor}
                  style={{ backgroundColor: `var(${swatch.token})` }}
                />
                <div className={styles.swatchMeta}>
                  <span className={styles.swatchName}>{swatch.name}</span>
                  <span className={`mono ${styles.swatchHex}`}>
                    {swatch.light} / {swatch.dark}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="works" className={styles.section} aria-labelledby="doors-heading">
          <div className={styles.sectionHeader}>
            <p className={`mono ${styles.eyebrow}`}>03 · DISCIPLINE ROUTES (/DOORS → /HOME#WORKS)</p>
            <h2 id="doors-heading" className={styles.sectionTitle}>
              Prepared Routes & Door Palette
            </h2>
          </div>

          <div className={styles.doorGrid}>
            {DISCIPLINE_DOORS.map((door) => (
              <Link key={door.id} href={door.slug} className={styles.doorCard}>
                <div className={styles.doorSwatch} style={{ backgroundColor: door.color }}>
                  <span className={`mono ${styles.doorOrder}`}>
                    0{door.order} {door.hidden ? "· HIDDEN" : ""}
                  </span>
                </div>
                <div className={styles.doorBody}>
                  <h3 className={styles.doorTitle}>{door.title}</h3>
                  <p className={`mono ${styles.doorSub}`}>{door.color}</p>
                  <p className={styles.doorDesc}>{door.summary}</p>
                  <span className={`mono ${styles.doorLink}`}>Open {door.slug} →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section id="about" className={styles.section} aria-labelledby="data-heading">
          <div className={styles.sectionHeader}>
            <p className={`mono ${styles.eyebrow}`}>04 · EDITABLE DATA LAYER (/JOURNEY → /HOME#ABOUT)</p>
            <h2 id="data-heading" className={styles.sectionTitle}>
              Structured Content Readiness
            </h2>
          </div>

          <div className={styles.twoCol}>
            <div className={styles.panelCard}>
              <h3 className={styles.cardHeading}>Ability Card Categories (No Numeric Scores)</h3>
              <ul className={styles.list}>
                {ABILITY_CARD_DATA.categories.map((cat) => (
                  <li key={cat.id} className={styles.listItem}>
                    <strong>{cat.label}</strong>
                    <span className={`mono ${styles.mutedText}`}>
                      {cat.techTags.join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.panelCard}>
              <h3 className={styles.cardHeading}>Journey Chapters (Thematic Mode)</h3>
              <ul className={styles.list}>
                {PUBLIC_JOURNEY_CHAPTERS.map((item) => (
                  <li key={item.id} className={styles.listItem}>
                    <strong>
                      {item.displayCode} — {item.title}
                    </strong>
                    <span className={`mono ${styles.mutedText}`}>{item.kicker}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
