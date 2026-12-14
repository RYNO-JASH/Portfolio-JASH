"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { DISCIPLINE_DOORS, type DisciplineDoor, type DisciplineSlug } from "@/data/doors";
import { useTheme } from "@/providers/ThemeProvider";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import {
  acquireBackgroundInert,
  hasModalInertOwner,
  releaseBackgroundInert,
} from "@/lib/isolation/backgroundInert";
import { clearPendingDoorReveal, requestDoorReveal } from "@/lib/doors/doorReveal";
import {
  DOOR_TRANSITION_TIMING,
  type SourceDoorRect,
  type TransitionDirection,
  type TransitionPhase,
} from "@/lib/transitions/doorTransition";
import { DoorTransitionLayer } from "@/components/transitions/DoorTransitionLayer";

export interface DoorEntryOptions {
  sourceEl?: HTMLElement | null;
  triggerFocusEl?: HTMLElement | null;
  initialLeafAngleDeg?: number;
  bypassModalGuard?: boolean;
}

interface DoorTransitionContextValue {
  phase: TransitionPhase;
  direction: TransitionDirection;
  activeDoor: DisciplineDoor | null;
  isTransitioning: boolean;
  startDoorEntry: (door: DisciplineDoor, options?: DoorEntryOptions) => void;
  startReturnToDoors: (fromSlug?: DisciplineSlug) => void;
  cancelTransition: () => void;
}

const DoorTransitionContext = createContext<DoorTransitionContextValue | null>(null);

const LOCK_ID = "door-transition";

function measureDoorRect(sourceEl: HTMLElement | null | undefined): SourceDoorRect | null {
  if (!sourceEl) return null;
  const rect = sourceEl.getBoundingClientRect();
  if (rect.width < 20 || rect.height < 40) return null;
  if (
    rect.right < 0 ||
    rect.left > window.innerWidth ||
    rect.bottom < 0 ||
    rect.top > window.innerHeight
  ) {
    return null;
  }
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
}

export function DoorTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { reducedMotion } = useTheme();
  const { lockScroll, unlockScroll } = useSmoothScroll();

  const [phase, setPhase] = useState<TransitionPhase>("idle");
  const [direction, setDirection] = useState<TransitionDirection>("entry");
  const [activeDoor, setActiveDoor] = useState<DisciplineDoor | null>(null);
  const [sourceRect, setSourceRect] = useState<SourceDoorRect | null>(null);
  const [initialLeafAngle, setInitialLeafAngle] = useState<number>(0);
  const [isReducedTransition, setIsReducedTransition] = useState<boolean>(false);

  const phaseRef = useRef<TransitionPhase>("idle");
  const tokenRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const focusRafRef = useRef<number | null>(null);
  const hasSourceCloneRef = useRef<boolean>(false);
  const isReducedTransitionRef = useRef<boolean>(false);
  const advanceFromPhaseRef = useRef<(token: number, expectedPhase: TransitionPhase) => void>(() => {});
  const targetRouteRef = useRef<string | null>(null);
  const originPathnameRef = useRef<string | null>(null);
  const sourceSlugRef = useRef<DisciplineSlug | null>(null);
  const returnRevealRafRef = useRef<number | null>(null);
  const triggerFocusRef = useRef<HTMLElement | null>(null);
  const focusRoomHeadingPendingRef = useRef<boolean>(false);
  const restoreHomeDoorPendingRef = useRef<DisciplineSlug | null>(null);

  const clearPendingTimersAndRafs = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (focusRafRef.current !== null) {
      window.cancelAnimationFrame(focusRafRef.current);
      focusRafRef.current = null;
    }
    if (returnRevealRafRef.current !== null) {
      window.cancelAnimationFrame(returnRevealRafRef.current);
      returnRevealRafRef.current = null;
    }
  }, []);

  const setPhaseSynced = useCallback((next: TransitionPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const scheduleSafeFocus = useCallback(
    (token: number, getTarget: () => HTMLElement | null) => {
      if (focusRafRef.current !== null) {
        window.cancelAnimationFrame(focusRafRef.current);
      }
      focusRafRef.current = window.requestAnimationFrame(() => {
        focusRafRef.current = null;
        if (tokenRef.current !== token || hasModalInertOwner()) return;
        const target = getTarget();
        if (
          target &&
          document.contains(target) &&
          target.getClientRects().length > 0
        ) {
          target.focus({ preventScroll: true });
        }
      });
    },
    [],
  );

  const cleanupToIdle = useCallback(
    (restoreTriggerFocus: boolean) => {
      clearPendingTimersAndRafs();
      const nextToken = ++tokenRef.current;
      targetRouteRef.current = null;
      originPathnameRef.current = null;
      hasSourceCloneRef.current = false;
      isReducedTransitionRef.current = false;
      setIsReducedTransition(false);
      releaseBackgroundInert(LOCK_ID);
      unlockScroll(LOCK_ID);
      delete document.documentElement.dataset.transitionActive;
      setPhaseSynced("idle");
      setActiveDoor(null);
      setSourceRect(null);
      setInitialLeafAngle(0);

      if (restoreTriggerFocus) {
        const el = triggerFocusRef.current;
        triggerFocusRef.current = null;
        focusRoomHeadingPendingRef.current = false;
        restoreHomeDoorPendingRef.current = null;
        clearPendingDoorReveal();
        scheduleSafeFocus(nextToken, () => el);
      } else {
        triggerFocusRef.current = null;
      }
    },
    [clearPendingTimersAndRafs, scheduleSafeFocus, setPhaseSynced, unlockScroll],
  );

  const cancelTransition = useCallback(() => {
    const current = phaseRef.current;
    if (current === "idle") return;

    const preCommit =
      current === "preparing" ||
      current === "handle-turn" ||
      current === "door-opening" ||
      current === "approaching" ||
      current === "return-preparing" ||
      current === "return-covering";

    if (preCommit) {
      cleanupToIdle(true);
    } else {
      focusRoomHeadingPendingRef.current = false;
      restoreHomeDoorPendingRef.current = null;
      clearPendingDoorReveal();
      cleanupToIdle(false);
    }
  }, [cleanupToIdle]);

  const scheduleFallback = useCallback(
    (token: number, delayMs: number, fn: () => void) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (tokenRef.current !== token) return;
        fn();
      }, delayMs);
    },
    [],
  );

  const commitEntryNavigation = useCallback(
    (token: number, slug: string) => {
      if (tokenRef.current !== token || phaseRef.current === "navigating") return;
      setPhaseSynced("navigating");
      focusRoomHeadingPendingRef.current = true;
      router.push(slug);
      scheduleFallback(token, DOOR_TRANSITION_TIMING.navigationTimeoutMs, () => {
        // Bounded navigation timeout recovery: reset all locks & pending focus
        focusRoomHeadingPendingRef.current = false;
        cleanupToIdle(false);
      });
    },
    [cleanupToIdle, router, scheduleFallback, setPhaseSynced],
  );

  const commitReturnNavigation = useCallback(
    (token: number) => {
      if (tokenRef.current !== token || phaseRef.current === "return-navigating") return;
      setPhaseSynced("return-navigating");
      router.push("/home#works");
      scheduleFallback(token, DOOR_TRANSITION_TIMING.navigationTimeoutMs, () => {
        restoreHomeDoorPendingRef.current = null;
        clearPendingDoorReveal();
        cleanupToIdle(false);
      });
    },
    [cleanupToIdle, router, scheduleFallback, setPhaseSynced],
  );

  // Advances state machine deterministically (whichever fires first: transitionend or bounded fallback)
  const advanceFromPhase = useCallback(
    (token: number, expectedPhase: TransitionPhase) => {
      if (tokenRef.current !== token || phaseRef.current !== expectedPhase) return;

      const slug = targetRouteRef.current;
      const buf = DOOR_TRANSITION_TIMING.transitionFallbackBufferMs;

      if (expectedPhase === "handle-turn") {
        setPhaseSynced("door-opening");
        scheduleFallback(token, DOOR_TRANSITION_TIMING.doorOpenMs + buf, () =>
          advanceFromPhaseRef.current(token, "door-opening"),
        );
        return;
      }

      if (expectedPhase === "door-opening") {
        setPhaseSynced("approaching");
        scheduleFallback(token, DOOR_TRANSITION_TIMING.approachMs + buf, () =>
          advanceFromPhaseRef.current(token, "approaching"),
        );
        return;
      }

      if (expectedPhase === "approaching" && slug) {
        commitEntryNavigation(token, slug);
        return;
      }

      if (expectedPhase === "revealing") {
        cleanupToIdle(false);
        if (focusRoomHeadingPendingRef.current) {
          focusRoomHeadingPendingRef.current = false;
          scheduleSafeFocus(tokenRef.current, () => document.getElementById("room-heading"));
        }
        return;
      }

      if (expectedPhase === "return-covering") {
        commitReturnNavigation(token);
        return;
      }

      if (expectedPhase === "return-revealing") {
        const targetSlug = restoreHomeDoorPendingRef.current;
        restoreHomeDoorPendingRef.current = null;
        cleanupToIdle(false);
        if (targetSlug) {
          requestDoorReveal(targetSlug);
        }
      }
    },
    [
      cleanupToIdle,
      commitEntryNavigation,
      commitReturnNavigation,
      scheduleFallback,
      scheduleSafeFocus,
      setPhaseSynced,
    ],
  );

  const onPhaseVisualComplete = useCallback(
    (completedPhase: TransitionPhase) => {
      advanceFromPhase(tokenRef.current, completedPhase);
    },
    [advanceFromPhase],
  );

  useEffect(() => {
    advanceFromPhaseRef.current = advanceFromPhase;
  }, [advanceFromPhase]);

  const startDoorEntry = useCallback(
    (door: DisciplineDoor, options?: DoorEntryOptions) => {
      if (phaseRef.current !== "idle") return;
      if (!options?.bypassModalGuard && hasModalInertOwner()) return;

      clearPendingTimersAndRafs();
      const isReduced =
        reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const token = ++tokenRef.current;

      sourceSlugRef.current = door.id;
      targetRouteRef.current = door.slug;
      originPathnameRef.current = pathname;
      triggerFocusRef.current =
        options?.triggerFocusEl ??
        (document.activeElement instanceof HTMLElement ? document.activeElement : null);

      if (isReduced) {
        isReducedTransitionRef.current = true;
        setIsReducedTransition(true);
        hasSourceCloneRef.current = false;
        acquireBackgroundInert(LOCK_ID);
        document.documentElement.dataset.transitionActive = "true";
        setDirection("entry");
        setActiveDoor(door);
        setSourceRect(null);
        commitEntryNavigation(token, door.slug);
        return;
      }

      const measuredRect = measureDoorRect(options?.sourceEl);
      hasSourceCloneRef.current = Boolean(measuredRect);
      isReducedTransitionRef.current = false;
      setIsReducedTransition(false);

      lockScroll(LOCK_ID);
      acquireBackgroundInert(LOCK_ID);
      document.documentElement.dataset.transitionActive = "true";
      setDirection("entry");
      setActiveDoor(door);
      setSourceRect(measuredRect);
      setInitialLeafAngle(options?.initialLeafAngleDeg ?? 0);
      setPhaseSynced("preparing");

      const buf = DOOR_TRANSITION_TIMING.transitionFallbackBufferMs;
      if (measuredRect) {
        scheduleFallback(token, 16, () => {
          setPhaseSynced("handle-turn");
          scheduleFallback(token, DOOR_TRANSITION_TIMING.handleTurnMs + buf, () =>
            advanceFromPhase(token, "handle-turn"),
          );
        });
      } else {
        scheduleFallback(token, 16, () => {
          setPhaseSynced("approaching");
          scheduleFallback(token, DOOR_TRANSITION_TIMING.navColorCoverMs + buf, () =>
            advanceFromPhase(token, "approaching"),
          );
        });
      }
    },
    [
      advanceFromPhase,
      clearPendingTimersAndRafs,
      commitEntryNavigation,
      lockScroll,
      pathname,
      reducedMotion,
      scheduleFallback,
      setPhaseSynced,
    ],
  );

  const startReturnToDoors = useCallback(
    (fromSlug?: DisciplineSlug) => {
      if (phaseRef.current !== "idle") return;
      if (hasModalInertOwner()) return;

      clearPendingTimersAndRafs();
      const returnSlug = fromSlug ?? sourceSlugRef.current;
      const door =
        DISCIPLINE_DOORS.find((d) => d.id === returnSlug) ?? DISCIPLINE_DOORS[0]!;
      const isReduced =
        reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const token = ++tokenRef.current;

      restoreHomeDoorPendingRef.current = returnSlug;
      targetRouteRef.current = "/home";
      originPathnameRef.current = pathname;

      if (isReduced) {
        isReducedTransitionRef.current = true;
        setIsReducedTransition(true);
        hasSourceCloneRef.current = false;
        acquireBackgroundInert(LOCK_ID);
        document.documentElement.dataset.transitionActive = "true";
        setDirection("return");
        setActiveDoor(door);
        setSourceRect(null);
        commitReturnNavigation(token);
        return;
      }

      isReducedTransitionRef.current = false;
      setIsReducedTransition(false);
      hasSourceCloneRef.current = false;
      lockScroll(LOCK_ID);
      acquireBackgroundInert(LOCK_ID);
      document.documentElement.dataset.transitionActive = "true";
      setDirection("return");
      setActiveDoor(door);
      setSourceRect(null);
      setPhaseSynced("return-preparing");

      const buf = DOOR_TRANSITION_TIMING.transitionFallbackBufferMs;
      scheduleFallback(token, 16, () => {
        setPhaseSynced("return-covering");
        scheduleFallback(token, DOOR_TRANSITION_TIMING.returnCoverMs + buf, () =>
          advanceFromPhase(token, "return-covering"),
        );
      });
    },
    [
      advanceFromPhase,
      clearPendingTimersAndRafs,
      commitReturnNavigation,
      lockScroll,
      pathname,
      reducedMotion,
      scheduleFallback,
      setPhaseSynced,
    ],
  );

  // Detect committed destination route and reveal cleanly
  useEffect(() => {
    const currentPhase = phaseRef.current;
    const token = tokenRef.current;

    if (currentPhase === "navigating" && pathname === targetRouteRef.current) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      window.scrollTo(0, 0);

      if (isReducedTransitionRef.current) {
        cleanupToIdle(false);
        if (focusRoomHeadingPendingRef.current) {
          focusRoomHeadingPendingRef.current = false;
          scheduleSafeFocus(tokenRef.current, () => document.getElementById("room-heading"));
        }
        return;
      }

      setPhaseSynced("revealing");
      scheduleFallback(
        token,
        DOOR_TRANSITION_TIMING.revealMs + DOOR_TRANSITION_TIMING.transitionFallbackBufferMs,
        () => advanceFromPhase(token, "revealing"),
      );
      return;
    }

    if (currentPhase === "return-navigating" && pathname === "/home") {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const targetSlug = restoreHomeDoorPendingRef.current;

      if (isReducedTransitionRef.current) {
        restoreHomeDoorPendingRef.current = null;
        cleanupToIdle(false);
        if (targetSlug) {
          requestDoorReveal(targetSlug);
        }
        return;
      }

      if (returnRevealRafRef.current !== null) {
        window.cancelAnimationFrame(returnRevealRafRef.current);
      }
      returnRevealRafRef.current = window.requestAnimationFrame(() => {
        returnRevealRafRef.current = null;
        if (tokenRef.current !== token) return;
        document.getElementById("works")?.scrollIntoView({ behavior: "instant" });
        if (targetSlug) {
          requestDoorReveal(targetSlug);
        }
        setPhaseSynced("return-revealing");
        scheduleFallback(
          token,
          DOOR_TRANSITION_TIMING.returnRevealMs + DOOR_TRANSITION_TIMING.transitionFallbackBufferMs,
          () => advanceFromPhase(token, "return-revealing"),
        );
      });
      return;
    }

    // Unexpected pathname change during an active transition: reset controller without navigating away from newer destination
    if (
      currentPhase !== "idle" &&
      originPathnameRef.current !== null &&
      pathname !== originPathnameRef.current
    ) {
      const isExpectedReturn =
        (currentPhase === "return-navigating" || currentPhase === "return-revealing") &&
        pathname === "/home";
      const isExpectedEntry =
        (currentPhase === "navigating" || currentPhase === "revealing") &&
        pathname === targetRouteRef.current;

      if (!isExpectedReturn && !isExpectedEntry) {
        focusRoomHeadingPendingRef.current = false;
        restoreHomeDoorPendingRef.current = null;
        clearPendingDoorReveal();
        cleanupToIdle(false);
      }
    }
  }, [
    advanceFromPhase,
    cleanupToIdle,
    pathname,
    scheduleFallback,
    scheduleSafeFocus,
    setPhaseSynced,
  ]);

  // Escape cancellation before commit (yields ONLY to actual modal dialogs, never our own inert)
  useEffect(() => {
    if (phase === "idle") return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (hasModalInertOwner()) return;
        event.preventDefault();
        cancelTransition();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cancelTransition, phase]);

  // Authoritative browser popstate & resize/breakpoint safety
  useEffect(() => {
    const handlePopState = () => {
      if (phaseRef.current !== "idle") {
        focusRoomHeadingPendingRef.current = false;
        restoreHomeDoorPendingRef.current = null;
        clearPendingDoorReveal();
        cleanupToIdle(false);
      }
    };

    const handleResize = () => {
      if (phaseRef.current !== "idle" && hasSourceCloneRef.current) {
        // Cancel pre-commit clone transitions if viewport geometry changes mid-opening
        const cur = phaseRef.current;
        if (cur === "preparing" || cur === "handle-turn" || cur === "door-opening") {
          cancelTransition();
        }
      }
    };

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("resize", handleResize, { passive: true });
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("resize", handleResize);
    };
  }, [cancelTransition, cleanupToIdle]);

  useEffect(() => {
    if (reducedMotion && phaseRef.current !== "idle" && !isReducedTransitionRef.current) {
      cancelTransition();
    }
  }, [cancelTransition, reducedMotion]);

  useEffect(() => {
    return () => {
      clearPendingTimersAndRafs();
      releaseBackgroundInert(LOCK_ID);
      unlockScroll(LOCK_ID);
      delete document.documentElement.dataset.transitionActive;
    };
  }, [clearPendingTimersAndRafs, unlockScroll]);

  const value = useMemo<DoorTransitionContextValue>(
    () => ({
      phase,
      direction,
      activeDoor,
      isTransitioning: phase !== "idle",
      startDoorEntry,
      startReturnToDoors,
      cancelTransition,
    }),
    [activeDoor, cancelTransition, direction, phase, startDoorEntry, startReturnToDoors],
  );

  return (
    <DoorTransitionContext.Provider value={value}>
      {children}
      <DoorTransitionLayer
        phase={phase}
        direction={direction}
        activeDoor={activeDoor}
        sourceRect={sourceRect}
        initialLeafAngle={initialLeafAngle}
        reducedMotion={reducedMotion || isReducedTransition}
        onPhaseVisualComplete={onPhaseVisualComplete}
      />
    </DoorTransitionContext.Provider>
  );
}

export function useDoorTransition(): DoorTransitionContextValue {
  const ctx = useContext(DoorTransitionContext);
  if (!ctx) {
    throw new Error("useDoorTransition must be used within DoorTransitionProvider");
  }
  return ctx;
}
