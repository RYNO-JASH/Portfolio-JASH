"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  JOURNEY_EDITORIAL_INTRO,
  PUBLIC_JOURNEY_CHAPTERS,
  type PublicThematicChapter,
} from "@/data/timeline";
import {
  computeRewindAngleDeg,
  computeSectionProgress,
  selectActiveChapterIndex,
} from "@/lib/journey/timelineProgress";
import { useTheme } from "@/providers/ThemeProvider";
import { useOverlay } from "@/providers/OverlayProvider";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { JourneyOdometer } from "./JourneyOdometer";
import { JourneyClockVisual } from "./JourneyClockVisual";
import { JourneyRewind } from "./JourneyRewind";
import { JourneyProgress } from "./JourneyProgress";
import { JourneyChapter } from "./JourneyChapter";
import styles from "./JourneyTimeline.module.css";

interface JourneyTimelineProps {
  chapters?: readonly PublicThematicChapter[];
}

export function JourneyTimeline({
  chapters = PUBLIC_JOURNEY_CHAPTERS,
}: JourneyTimelineProps) {
  const { reducedMotion } = useTheme();
  const { activeOverlay } = useOverlay();
  const { scrollToTarget } = useSmoothScroll();

  const [activeIndex, setActiveIndex] = useState(0);
  const [isCompactViewport, setIsCompactViewport] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);
  const clockRingRef = useRef<SVGGElement>(null);
  const rewindDiscRef = useRef<SVGGElement>(null);
  const spineFillRef = useRef<HTMLDivElement>(null);
  const inlineFillRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  const activeChapter = chapters[activeIndex] ?? chapters[0]!;
  const totalCount = chapters.length;
  const formattedTotal = String(totalCount).padStart(2, "0");

  useEffect(() => {
    const syncViewportFlag = () => {
      setIsCompactViewport(window.innerWidth < 1024);
    };
    syncViewportFlag();
    window.addEventListener("resize", syncViewportFlag, { passive: true });
    return () => window.removeEventListener("resize", syncViewportFlag);
  }, []);

  const syncGeometry = useCallback(() => {
    const section = sectionRef.current;
    if (!section) return;

    const vh = window.innerHeight || 1;
    const secRect = section.getBoundingClientRect();
    const progress = computeSectionProgress(secRect.top, secRect.height, vh);

    const tops: number[] = [];
    const heights: number[] = [];
    for (let i = 0; i < chapters.length; i++) {
      const el = chapterRefs.current[i];
      if (el) {
        const r = el.getBoundingClientRect();
        tops.push(r.top);
        heights.push(r.height);
      } else {
        tops.push(0);
        heights.push(0);
      }
    }

    const atBottom =
      window.scrollY + vh >= document.documentElement.scrollHeight - 12;
    const nextIdx = atBottom
      ? Math.max(0, chapters.length - 1)
      : selectActiveChapterIndex(tops, heights, vh);
    setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));

    section.style.setProperty("--journey-progress", progress.toFixed(4));
    if (spineFillRef.current) {
      spineFillRef.current.style.transform = `scaleY(${progress.toFixed(4)})`;
    }
    if (inlineFillRef.current) {
      inlineFillRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    const angle = reducedMotion ? 0 : computeRewindAngleDeg(progress);
    if (rewindDiscRef.current) {
      rewindDiscRef.current.style.transform = `rotate(${angle.toFixed(1)}deg)`;
    }
    if (clockRingRef.current) {
      const dialAngle = reducedMotion ? 0 : progress * 45;
      clockRingRef.current.style.transform = `rotate(${dialAngle.toFixed(2)}deg)`;
    }
  }, [chapters.length, reducedMotion]);

  useEffect(() => {
    if (activeOverlay !== "none") return;

    const scheduleSync = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        syncGeometry();
      });
    };

    syncGeometry();
    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync, { passive: true });

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => scheduleSync())
        : null;
    if (ro && sectionRef.current) ro.observe(sectionRef.current);

    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) scheduleSync();
    });

    return () => {
      cancelled = true;
      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", scheduleSync);
      ro?.disconnect();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [activeOverlay, syncGeometry]);

  const handleRewind = () => {
    const section = sectionRef.current;
    if (!section) return;
    scrollToTarget(section);
  };

  return (
    <section
      id="about"
      ref={sectionRef}
      className={styles.journeySection}
      aria-labelledby="about-heading"
      data-journey-section="true"
      data-active-chapter={activeChapter.chapterNumber}
      style={
        {
          "--ambient-c1": activeChapter.ambientC1,
          "--ambient-c2": activeChapter.ambientC2,
        } as CSSProperties
      }
    >
      <div className={styles.ambientBackdrop} aria-hidden="true" />

      <div className={`shell ${styles.container}`}>
        <div className={styles.instrumentColumn}>
          <div className={styles.stickyInstrument} data-journey-sticky="true">
            <div className={styles.clockLayer}>
              <JourneyClockVisual ringRef={clockRingRef} />
            </div>

            <p className={`mono ${styles.eyebrow}`}>
              • {JOURNEY_EDITORIAL_INTRO.eyebrow}
            </p>
            <h2 id="about-heading" className={styles.heading}>
              {JOURNEY_EDITORIAL_INTRO.heading}
            </h2>
            <p className={styles.supportingCopy}>
              {JOURNEY_EDITORIAL_INTRO.supportingCopy}
            </p>

            <div className={styles.odometerRow}>
              <JourneyOdometer
                mode="chapter"
                value={activeChapter.chapterNumber}
                compact={isCompactViewport}
                accessibleLabel={`Chapter ${activeChapter.displayCode} of ${formattedTotal}: ${activeChapter.title}`}
              />
            </div>

            <p className={`mono ${styles.activeKicker}`} data-journey-active-kicker="true">
              {activeChapter.kicker}
            </p>

            <div className={styles.controlsRow}>
              <JourneyRewind discRef={rewindDiscRef} onRewind={handleRewind} />

              <span className={`mono ${styles.counterLabel}`} data-journey-counter="true">
                {activeChapter.displayCode}{" "}
                <span className={styles.counterMuted}>/ {formattedTotal}</span>
              </span>

              <div className={styles.inlineProgressTrack} aria-hidden="true">
                <div
                  ref={inlineFillRef}
                  className={styles.inlineProgressFill}
                  data-journey-inline-fill="true"
                />
              </div>
            </div>
          </div>
        </div>

        <div className={styles.spineColumn}>
          <JourneyProgress
            spineFillRef={spineFillRef}
            activeIndex={activeIndex}
            total={totalCount}
          />
        </div>

        <div className={styles.chaptersColumn}>
          {chapters.map((chapter, index) => (
            <JourneyChapter
              key={chapter.id}
              chapter={chapter}
              isActive={index === activeIndex}
              setChapterRef={(el) => {
                chapterRefs.current[index] = el;
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
