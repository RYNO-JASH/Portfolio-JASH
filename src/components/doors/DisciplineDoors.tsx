"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { DISCIPLINE_DOORS, type DisciplineDoor, type DisciplineSlug } from "@/data/doors";
import { useTheme } from "@/providers/ThemeProvider";
import { useOverlay } from "@/providers/OverlayProvider";
import { useDoorTransition } from "@/providers/DoorTransitionProvider";
import { isModifiedNavigationClick } from "@/lib/transitions/doorTransition";
import { hasTransitionInertOwner } from "@/lib/isolation/backgroundInert";
import {
  DOOR_REVEAL_EVENT,
  consumePendingDoorReveal,
} from "@/lib/doors/doorReveal";
import { ArchitecturalDoor } from "./ArchitecturalDoor";
import styles from "./DisciplineDoors.module.css";

const PRIMARY_DOORS = DISCIPLINE_DOORS.filter((door) => !door.hidden);
const HIDDEN_LAB_DOOR = DISCIPLINE_DOORS.find((door) => door.hidden);
const SHORT_LANDSCAPE_MAX_HEIGHT = 640;

export function DisciplineDoors() {
  const { reducedMotion } = useTheme();
  const { activeOverlay } = useOverlay();
  const { isTransitioning, startDoorEntry } = useDoorTransition();

  const [hoveredDoorId, setHoveredDoorId] = useState<DisciplineSlug | null>(null);
  const [focusedDoorId, setFocusedDoorId] = useState<DisciplineSlug | null>(null);
  const [labOpen, setLabOpen] = useState(false);
  const [mobileActiveIndex, setMobileActiveIndex] = useState(0);

  const runwayRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const labTriggerRef = useRef<HTMLButtonElement>(null);
  const isFocusScrollingRef = useRef(false);
  const returnFocusRafRef = useRef<number | null>(null);
  const activeOverlayRef = useRef(activeOverlay);

  useEffect(() => {
    activeOverlayRef.current = activeOverlay;
  }, [activeOverlay]);

  const activeDoorId = hoveredDoorId ?? focusedDoorId;
  const activeDesktopDoor: DisciplineDoor | undefined = PRIMARY_DOORS.find(
    (d) => d.id === activeDoorId,
  );
  const activeDoorOrder = activeDesktopDoor?.order ?? 1;
  const infoPanelSide = activeDoorOrder <= 2 ? "right" : "left";

  const activeMobileDoor: DisciplineDoor =
    PRIMARY_DOORS[mobileActiveIndex] ?? PRIMARY_DOORS[0]!;

  // Reset desktop-only Lab drawer if viewport shrinks below 1024px
  useEffect(() => {
    const syncBreakpoint = () => {
      if (window.innerWidth < 1024) {
        setLabOpen(false);
        setHoveredDoorId(null);
        setFocusedDoorId(null);
      }
    };
    window.addEventListener("resize", syncBreakpoint, { passive: true });
    return () => window.removeEventListener("resize", syncBreakpoint);
  }, []);

  // Mobile/Tablet (<1024px) vertical-scroll sticky progression + native horizontal fallback sync
  useEffect(() => {
    const syncNativeFallbackIndex = () => {
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!viewport || !track) return;

      const vpRect = viewport.getBoundingClientRect();
      const vpCenter = vpRect.left + vpRect.width / 2;
      const doorNodes = Array.from(track.querySelectorAll<HTMLElement>("[data-door-id]"));

      let bestIdx = 0;
      let bestDist = Infinity;
      doorNodes.forEach((node, idx) => {
        const r = node.getBoundingClientRect();
        const center = r.left + r.width / 2;
        const dist = Math.abs(center - vpCenter);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });

      setMobileActiveIndex((prev) => (prev === bestIdx ? prev : bestIdx));
    };

    const syncTrack = () => {
      const runway = runwayRef.current;
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!runway || !viewport || !track) return;

      const isDesktop = window.innerWidth >= 1024;
      const isShortLandscape = window.innerHeight <= SHORT_LANDSCAPE_MAX_HEIGHT;
      const useNativeFallback = reducedMotion || isShortLandscape;

      if (isDesktop) {
        track.style.transform = "";
        track.dataset.trackX = "0";
        track.dataset.scrollProgress = "0";
        viewport.scrollLeft = 0;
        return;
      }

      if (useNativeFallback) {
        track.style.transform = "";
        track.dataset.trackX = String(Math.round(viewport.scrollLeft));
        track.dataset.scrollProgress = "0";
        syncNativeFallbackIndex();
        return;
      }

      if (viewport.scrollLeft !== 0) {
        viewport.scrollLeft = 0;
      }

      if (activeOverlay !== "none" || isTransitioning) return;

      const rect = runway.getBoundingClientRect();
      const totalScrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
      const rawProgress = Math.min(1, Math.max(0, -rect.top / totalScrollable));

      const maxShift = Math.max(0, track.scrollWidth - viewport.clientWidth);
      const trackX = rawProgress * maxShift;

      track.style.transform = `translate3d(-${trackX.toFixed(1)}px, 0, 0)`;
      track.dataset.trackX = trackX.toFixed(1);
      track.dataset.scrollProgress = rawProgress.toFixed(3);

      if (!isFocusScrollingRef.current) {
        const nextIndex = Math.min(
          PRIMARY_DOORS.length - 1,
          Math.max(0, Math.round(rawProgress * (PRIMARY_DOORS.length - 1))),
        );
        setMobileActiveIndex((prev) => (prev === nextIndex ? prev : nextIndex));
      }
    };

    syncTrack();
    const viewportEl = viewportRef.current;
    window.addEventListener("scroll", syncTrack, { passive: true });
    window.addEventListener("resize", syncTrack, { passive: true });
    viewportEl?.addEventListener("scroll", syncNativeFallbackIndex, { passive: true });

    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => syncTrack()) : null;
    if (ro && trackRef.current) ro.observe(trackRef.current);
    if (ro && viewportEl) ro.observe(viewportEl);

    return () => {
      window.removeEventListener("scroll", syncTrack);
      window.removeEventListener("resize", syncTrack);
      viewportEl?.removeEventListener("scroll", syncNativeFallbackIndex);
      ro?.disconnect();
    };
  }, [reducedMotion, activeOverlay, isTransitioning]);

  // Synchronize keyboard focus on mobile doors into view without focus/scroll feedback loops
  const handleMobileDoorFocus = useCallback(
    (index: number) => {
      const runway = runwayRef.current;
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!runway || !viewport || !track) return;

      setMobileActiveIndex(index);

      const useNativeFallback =
        reducedMotion || window.innerHeight <= SHORT_LANDSCAPE_MAX_HEIGHT;
      const doorNodes = track.querySelectorAll<HTMLElement>("[data-door-id]");
      const targetDoor = doorNodes[index];

      if (useNativeFallback) {
        targetDoor?.scrollIntoView({ behavior: "auto", inline: "center", block: "nearest" });
        return;
      }

      const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
      const totalScrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
      const targetProgress = index / Math.max(1, PRIMARY_DOORS.length - 1);
      const targetY = Math.round(runwayTop + targetProgress * totalScrollable);

      if (Math.abs(window.scrollY - targetY) > 12) {
        isFocusScrollingRef.current = true;
        window.scrollTo({ top: targetY, behavior: "auto" });
        window.requestAnimationFrame(() => {
          isFocusScrollingRef.current = false;
        });
      }
    },
    [reducedMotion],
  );

  // Close Experimental Lab drawer on Escape only when no shared overlay modal is active
  useEffect(() => {
    if (!labOpen || activeOverlay !== "none") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLabOpen(false);
        labTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [labOpen, activeOverlay]);

  // Deterministic return-to-doors reveal across desktop, sticky mobile, fallback, and Experimental Lab
  useEffect(() => {
    const revealDoorBySlug = (slug: DisciplineSlug) => {
      const isDesktop = window.innerWidth >= 1024;
      if (isDesktop) {
        if (slug === "experimental-lab") {
          labTriggerRef.current?.focus({ preventScroll: true });
          return;
        }
        const desktopLink = document.querySelector<HTMLElement>(
          `[data-doors-desktop-gallery] [data-door-id="${slug}"] a`,
        );
        desktopLink?.focus({ preventScroll: true });
        return;
      }

      if (slug === "experimental-lab") {
        runwayRef.current?.scrollIntoView({ behavior: "instant" });
        const labLink = document.querySelector<HTMLElement>("[data-mobile-lab-link]");
        labLink?.focus({ preventScroll: true });
        return;
      }

      const idx = PRIMARY_DOORS.findIndex((d) => d.id === slug);
      if (idx < 0) return;

      setMobileActiveIndex(idx);
      const runway = runwayRef.current;
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!runway || !viewport || !track) return;

      const useNativeFallback =
        reducedMotion || window.innerHeight <= SHORT_LANDSCAPE_MAX_HEIGHT;
      const doorEl = track.querySelector<HTMLElement>(`[data-door-id="${slug}"]`);
      const doorLink = doorEl?.querySelector<HTMLElement>("a");

      if (useNativeFallback) {
        runway.scrollIntoView({ behavior: "instant" });
        doorEl?.scrollIntoView({ behavior: "auto", inline: "center", block: "nearest" });
        doorLink?.focus({ preventScroll: true });
        return;
      }

      const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
      const totalScrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
      const targetProgress = idx / Math.max(1, PRIMARY_DOORS.length - 1);
      const targetY = Math.round(runwayTop + targetProgress * totalScrollable);

      isFocusScrollingRef.current = true;
      window.scrollTo({ top: targetY, behavior: "auto" });
      if (returnFocusRafRef.current !== null) {
        window.cancelAnimationFrame(returnFocusRafRef.current);
      }
      returnFocusRafRef.current = window.requestAnimationFrame(() => {
        returnFocusRafRef.current = null;
        isFocusScrollingRef.current = false;
        if (
          activeOverlayRef.current === "none" &&
          !hasTransitionInertOwner() &&
          doorLink &&
          doorLink.isConnected
        ) {
          doorLink.focus({ preventScroll: true });
        }
      });
    };

    const pending = consumePendingDoorReveal();
    if (pending) {
      revealDoorBySlug(pending);
    }

    const onRevealEvent = (e: Event) => {
      const slug = (e as CustomEvent<{ slug: DisciplineSlug }>).detail?.slug;
      consumePendingDoorReveal();
      if (slug) revealDoorBySlug(slug);
    };
    window.addEventListener(DOOR_REVEAL_EVENT, onRevealEvent);
    return () => {
      window.removeEventListener(DOOR_REVEAL_EVENT, onRevealEvent);
      if (returnFocusRafRef.current !== null) {
        window.cancelAnimationFrame(returnFocusRafRef.current);
        returnFocusRafRef.current = null;
      }
    };
  }, [reducedMotion]);

  return (
    <section
      id="works"
      className={styles.worksSection}
      aria-label="Explore my disciplines"
      data-doors-section="true"
    >
      {/* Desktop Architectural Gallery (>= 1024px) */}
      <div className={styles.desktopStage}>
        <div className={styles.intro}>
          <h2 id="works-heading" className={styles.heading}>
            Explore my disciplines.
          </h2>
          <p className={styles.subtitle}>
            Different disciplines. One curiosity for building things that work.
          </p>
        </div>

        <div className={styles.desktopGalleryWrap}>
          <div
            className={styles.desktopGallery}
            data-doors-desktop-gallery="true"
            onMouseLeave={() => setHoveredDoorId(null)}
          >
            {PRIMARY_DOORS.map((door) => (
              <div
                key={door.id}
                onMouseEnter={() => {
                  if (!labOpen) setHoveredDoorId(door.id);
                }}
                onMouseLeave={() => {
                  setHoveredDoorId((curr) => (curr === door.id ? null : curr));
                }}
                onFocusCapture={() => {
                  if (!labOpen) setFocusedDoorId(door.id);
                }}
                onBlurCapture={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setFocusedDoorId((curr) => (curr === door.id ? null : curr));
                  }
                }}
              >
                <ArchitecturalDoor
                  door={door}
                  isActive={activeDoorId === door.id && !labOpen}
                  isDimmed={
                    (activeDoorId !== null && activeDoorId !== door.id) || labOpen
                  }
                />
              </div>
            ))}

            {/* Hover/Focus Information Overlay */}
            <div
              className={styles.desktopInfoPanel}
              data-visible={Boolean(activeDesktopDoor && !labOpen) ? "true" : "false"}
              data-side={infoPanelSide}
              aria-hidden={!activeDesktopDoor || labOpen}
            >
              {activeDesktopDoor ? (
                <>
                  <h3 className={styles.infoTitle}>{activeDesktopDoor.title}</h3>
                  <p className={`mono ${styles.infoEyebrow}`}>{activeDesktopDoor.eyebrow}</p>
                  <ul className={styles.infoList}>
                    {activeDesktopDoor.capabilities.slice(0, 4).map((cap) => (
                      <li key={cap} className={styles.infoItem}>
                        <span className={styles.infoCheck} aria-hidden="true">
                          ✓
                        </span>
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          </div>

          {/* Subtle Discoverable 5th Door: Experimental Lab */}
          {HIDDEN_LAB_DOOR ? (
            <>
              <div className={styles.labTriggerWrap}>
                <button
                  ref={labTriggerRef}
                  type="button"
                  className={styles.labTrigger}
                  aria-expanded={labOpen}
                  aria-controls="experimental-lab-door"
                  data-lab-trigger="true"
                  onClick={() => {
                    setHoveredDoorId(null);
                    setFocusedDoorId(null);
                    setLabOpen((prev) => !prev);
                  }}
                >
                  <span className={styles.labDot} aria-hidden="true" />
                  <span>05 · Experimental Lab</span>
                </button>
              </div>

              <div
                id="experimental-lab-door"
                className={styles.labDrawer}
                data-open={labOpen ? "true" : "false"}
                aria-hidden={!labOpen}
              >
                <button
                  type="button"
                  className={styles.labCloseBtn}
                  tabIndex={labOpen ? 0 : -1}
                  onClick={() => {
                    setLabOpen(false);
                    labTriggerRef.current?.focus();
                  }}
                >
                  Hide 5th door ×
                </button>
                <ArchitecturalDoor
                  door={HIDDEN_LAB_DOOR}
                  isActive={labOpen}
                  tabIndex={labOpen ? 0 : -1}
                />
              </div>
            </>
          ) : null}
        </div>

        <div className={styles.baseboard} aria-hidden="true" />
      </div>

      {/* Mobile & Tablet Scroll-Driven Horizontal Exploration (< 1024px) */}
      <div ref={runwayRef} className={styles.mobileRunway} data-doors-mobile-runway="true">
        <div className={styles.mobileSticky} data-doors-mobile-sticky="true">
          <div className={styles.mobileTop}>
            <h2 className={styles.heading}>Explore my disciplines.</h2>
            <div className={styles.mobileDivider} aria-hidden="true" />

            <div>
              <h3 className={styles.mobileInfoTitle} data-mobile-active-title="true">
                {activeMobileDoor.title}
              </h3>
              <p className={`mono ${styles.mobileInfoEyebrow}`}>{activeMobileDoor.eyebrow}</p>
            </div>

            <ul className={styles.mobileInfoList}>
              {activeMobileDoor.capabilities.slice(0, 3).map((cap) => (
                <li key={cap} className={styles.mobileInfoItem}>
                  <span className={styles.infoCheck} aria-hidden="true">
                    ✓
                  </span>
                  <span>{cap}</span>
                </li>
              ))}
            </ul>

            <div className={styles.mobileProgressRow}>
              <div className={styles.progressDots} aria-hidden="true">
                {PRIMARY_DOORS.map((door, idx) => (
                  <span
                    key={door.id}
                    className={styles.progressDot}
                    data-active={idx === mobileActiveIndex ? "true" : "false"}
                  />
                ))}
              </div>

              {HIDDEN_LAB_DOOR ? (
                <Link
                  href={HIDDEN_LAB_DOOR.slug}
                  className={styles.mobileLabLink}
                  data-mobile-lab-link="true"
                  onClick={(event) => {
                    if (isModifiedNavigationClick(event)) return;
                    event.preventDefault();
                    startDoorEntry(HIDDEN_LAB_DOOR, {
                      sourceEl: null,
                      triggerFocusEl: event.currentTarget,
                    });
                  }}
                >
                  <span className={styles.labDot} aria-hidden="true" />
                  <span>05 · Experimental Lab →</span>
                </Link>
              ) : null}
            </div>
          </div>

          <div className={styles.mobileTrackArea}>
            <div ref={viewportRef} className={styles.mobileTrackViewport}>
              <div
                ref={trackRef}
                className={styles.mobileTrack}
                data-doors-mobile-track="true"
                data-track-x="0"
                data-scroll-progress="0"
              >
                {PRIMARY_DOORS.map((door, idx) => (
                  <div
                    key={door.id}
                    onFocusCapture={() => handleMobileDoorFocus(idx)}
                  >
                    <ArchitecturalDoor
                      door={door}
                      isActive={idx === mobileActiveIndex}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.baseboard} aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
