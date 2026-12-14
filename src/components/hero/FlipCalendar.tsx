"use client";

import { useCallback, useEffect, useRef, useState, type TransitionEvent } from "react";
import { useTheme } from "@/providers/ThemeProvider";
import { useOverlay } from "@/providers/OverlayProvider";
import styles from "./FlipCalendar.module.css";

export const CALENDAR_TIMING = {
  autoIntervalMs: 4000,
  prepareMs: 20,
  flipDurationMs: 850,
  settleDurationMs: 120,
  fallbackBufferMs: 140,
} as const;

export type CalendarPhase = "idle" | "preparing" | "flipping" | "settling";

interface FlipCalendarProps {
  roles: readonly string[];
  onRoleChange?: (role: string, index: number) => void;
}

const SPIRAL_RINGS = Array.from({ length: 14 }, (_, i) => i);

function formatIndex(index: number, total: number): string {
  return `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
}

export function FlipCalendar({ roles, onRoleChange }: FlipCalendarProps) {
  const { reducedMotion } = useTheme();
  const { activeOverlay } = useOverlay();

  const total = roles.length;
  const [committedIndex, setCommittedIndex] = useState(0);
  const [incomingIndex, setIncomingIndex] = useState(total > 1 ? 1 : 0);
  const [phase, setPhase] = useState<CalendarPhase>("idle");

  const [isHovered, setIsHovered] = useState(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState(false);
  const [isDocumentHidden, setIsDocumentHidden] = useState(false);
  const [isInViewport, setIsInViewport] = useState(true);
  const [userPaused, setUserPaused] = useState(false);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<CalendarPhase>("idle");
  const committedRef = useRef(0);
  const incomingRef = useRef(total > 1 ? 1 : 0);
  const flipTokenRef = useRef(0);
  const stepTimerRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const onRoleChangeRef = useRef(onRoleChange);

  useEffect(() => {
    onRoleChangeRef.current = onRoleChange;
  }, [onRoleChange]);

  const clearStepTimer = useCallback(() => {
    if (stepTimerRef.current !== null) {
      window.clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
  }, []);

  const clearAutoTimer = useCallback(() => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  }, []);

  const commitIndex = useCallback(
    (nextIdx: number) => {
      clearStepTimer();
      flipTokenRef.current += 1;
      committedRef.current = nextIdx;
      const followingIdx = (nextIdx + 1) % total;
      incomingRef.current = followingIdx;
      phaseRef.current = "idle";
      setCommittedIndex(nextIdx);
      setIncomingIndex(followingIdx);
      setPhase("idle");
      onRoleChangeRef.current?.(roles[nextIdx] ?? "", nextIdx);
    },
    [clearStepTimer, roles, total],
  );

  const enterSettlePhase = useCallback(
    (expectedToken: number, nextIdx: number) => {
      if (flipTokenRef.current !== expectedToken) return;
      if (phaseRef.current !== "flipping") return;

      clearStepTimer();
      phaseRef.current = "settling";
      setPhase("settling");

      stepTimerRef.current = window.setTimeout(() => {
        if (flipTokenRef.current !== expectedToken) return;
        commitIndex(nextIdx);
      }, CALENDAR_TIMING.settleDurationMs);
    },
    [clearStepTimer, commitIndex],
  );

  const triggerAdvance = useCallback(() => {
    if (total <= 1) return;
    if (phaseRef.current !== "idle") return;

    const nextIdx = (committedRef.current + 1) % total;

    if (reducedMotion) {
      commitIndex(nextIdx);
      return;
    }

    clearAutoTimer();
    clearStepTimer();

    flipTokenRef.current += 1;
    const myToken = flipTokenRef.current;

    incomingRef.current = nextIdx;
    phaseRef.current = "preparing";
    setIncomingIndex(nextIdx);
    setPhase("preparing");

    stepTimerRef.current = window.setTimeout(() => {
      if (flipTokenRef.current !== myToken) return;
      phaseRef.current = "flipping";
      setPhase("flipping");

      // Bounded fallback timer ensures interrupted transitions never leave the calendar stuck
      stepTimerRef.current = window.setTimeout(() => {
        enterSettlePhase(myToken, nextIdx);
      }, CALENDAR_TIMING.flipDurationMs + CALENDAR_TIMING.fallbackBufferMs);
    }, CALENDAR_TIMING.prepareMs);
  }, [clearAutoTimer, clearStepTimer, commitIndex, enterSettlePhase, reducedMotion, total]);

  const handleFlipTransitionEnd = useCallback(
    (event: TransitionEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) return;
      if (event.propertyName !== "transform") return;
      if (phaseRef.current !== "flipping") return;
      enterSettlePhase(flipTokenRef.current, incomingRef.current);
    },
    [enterSettlePhase],
  );

  // Visibility & viewport pause listeners
  useEffect(() => {
    const handleVisibility = () => {
      setIsDocumentHidden(document.visibilityState === "hidden");
    };
    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);

    const el = wrapperRef.current;
    let observer: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            setIsInViewport(entry.isIntersecting);
          }
        },
        { threshold: 0.1 },
      );
      observer.observe(el);
    }

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      observer?.disconnect();
    };
  }, []);

  // If reducedMotion turns on mid-flip, commit immediately so calendar never sticks
  useEffect(() => {
    if (reducedMotion && phaseRef.current !== "idle") {
      clearStepTimer();
      const target = incomingRef.current;
      const id = window.requestAnimationFrame(() => {
        commitIndex(target);
      });
      return () => window.cancelAnimationFrame(id);
    }
    return undefined;
  }, [clearStepTimer, commitIndex, reducedMotion]);

  const isPaused =
    reducedMotion ||
    userPaused ||
    isHovered ||
    isFocusedWithin ||
    isDocumentHidden ||
    !isInViewport ||
    activeOverlay !== "none";

  // Automatic cycling timer (only schedules when idle & unpaused)
  useEffect(() => {
    clearAutoTimer();
    if (isPaused || phase !== "idle" || total <= 1) {
      return undefined;
    }

    autoTimerRef.current = window.setTimeout(() => {
      triggerAdvance();
    }, CALENDAR_TIMING.autoIntervalMs);

    return () => {
      clearAutoTimer();
    };
  }, [clearAutoTimer, committedIndex, isPaused, phase, total, triggerAdvance]);

  // Cleanup all timers on unmount
  useEffect(() => {
    return () => {
      flipTokenRef.current += 1;
      clearStepTimer();
      clearAutoTimer();
    };
  }, [clearAutoTimer, clearStepTimer]);

  const currentRole = roles[committedIndex] ?? "";
  const nextRole = roles[incomingIndex] ?? currentRole;
  const isAnimating = phase !== "idle";
  const underRole = isAnimating ? nextRole : currentRole;
  const underIndex = isAnimating ? incomingIndex : committedIndex;

  const handleMouseEnter = () => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      setIsHovered(true);
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  return (
    <div
      ref={wrapperRef}
      className={styles.wrapper}
      data-calendar-phase={phase}
      data-calendar-paused={isPaused ? "true" : "false"}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocusCapture={() => setIsFocusedWithin(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsFocusedWithin(false);
        }
      }}
    >
      <div className={styles.row}>
        <button
          type="button"
          className={styles.trigger}
          onClick={triggerAdvance}
          aria-label={`Advance role: currently ${currentRole} (${committedIndex + 1} of ${total}). Activate to show next role.`}
        >
          <div className={styles.pad}>
            {/* Stationary 12 metallic spiral loops */}
            <svg
              className={styles.spirals}
              viewBox="0 0 360 28"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="ringMetal" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#6c6864" />
                  <stop offset="35%" stopColor="#e8e4e0" />
                  <stop offset="70%" stopColor="#9c9690" />
                  <stop offset="100%" stopColor="#585450" />
                </linearGradient>
              </defs>
              {SPIRAL_RINGS.map((ringIndex) => {
                const cx = 16 + ringIndex * 25.2;
                return (
                  <g key={ringIndex}>
                    {/* Punched paper hole */}
                    <ellipse cx={cx} cy="22" rx="4.2" ry="3.2" fill="#231f1e" opacity="0.78" />
                    {/* Wire shadow */}
                    <path
                      d={`M ${cx - 3.2} 22 C ${cx - 5.2} 9, ${cx - 2.4} 2.5, ${cx + 0.4} 2.5 C ${cx + 3.4} 2.5, ${cx + 4.8} 9.5, ${cx + 2.4} 22`}
                      fill="none"
                      stroke="rgba(18, 16, 16, 0.35)"
                      strokeWidth="4.4"
                      strokeLinecap="round"
                    />
                    {/* Curved metallic spiral wire */}
                    <path
                      d={`M ${cx - 3.4} 21.5 C ${cx - 5.4} 8.5, ${cx - 2.6} 2, ${cx + 0.2} 2 C ${cx + 3.2} 2, ${cx + 4.6} 9, ${cx + 2.2} 21.5`}
                      fill="none"
                      stroke="url(#ringMetal)"
                      strokeWidth="3.1"
                      strokeLinecap="round"
                    />
                    {/* Specular rim highlight */}
                    <path
                      d={`M ${cx - 2.4} 13 C ${cx - 3.1} 6.5, ${cx - 1.2} 3.2, ${cx + 0.8} 3.2`}
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.7)"
                      strokeWidth="1"
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Layer 1 & 2: Stationary rear stack + Incoming / Committed Sheet */}
            <div className={`${styles.sheet} ${styles.sheetBase}`} aria-hidden="true">
              <span className={styles.role}>{underRole}</span>
              <span className={`mono ${styles.counter}`}>
                {formatIndex(underIndex, total)}
              </span>
              <span
                className={`${styles.castShadow} ${
                  phase === "flipping" ? styles.castShadowActive : ""
                }`}
              />
            </div>

            {/* Layer 3 & 4: Outgoing animated sheet with front & rear paper faces */}
            {isAnimating && (
              <div
                className={`${styles.sheetFlipper} ${
                  phase === "flipping" || phase === "settling"
                    ? styles.sheetFlipperActive
                    : ""
                } ${phase === "settling" ? styles.sheetFlipperSettle : ""}`}
                onTransitionEnd={handleFlipTransitionEnd}
                aria-hidden="true"
              >
                <div className={`${styles.sheet} ${styles.faceFront}`}>
                  <span className={styles.role}>{currentRole}</span>
                  <span className={`mono ${styles.counter}`}>
                    {formatIndex(committedIndex, total)}
                  </span>
                </div>
                <div className={`${styles.sheet} ${styles.faceBack}`} />
              </div>
            )}
          </div>
        </button>

        <button
          type="button"
          className={styles.pauseBtn}
          aria-pressed={userPaused}
          aria-label={
            userPaused ? "Resume automatic role rotation" : "Pause automatic role rotation"
          }
          title={userPaused ? "Resume rotation" : "Pause rotation"}
          onClick={() => setUserPaused((prev) => !prev)}
        >
          <span aria-hidden="true">{userPaused ? "▶" : "❚❚"}</span>
        </button>
      </div>
    </div>
  );
}
