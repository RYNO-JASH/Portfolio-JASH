"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "@/providers/ThemeProvider";
import { useOverlay } from "@/providers/OverlayProvider";
import {
  ROPE_CONFIG,
  applyRopeImpulse,
  clampDragTarget,
  createRope,
  isRopeSettled,
  snapRopeToRest,
  stepRope,
  type DragTarget,
  type RopeBounds,
  type RopeParticle,
} from "@/lib/physics/rope";
import styles from "./ThemePullCord.module.css";

export type PullCordState = "resting" | "dragging" | "armed" | "released" | "settling";

const CANVAS_WIDTH = 160;
const ANCHOR_OFFSET_FROM_RIGHT = 28;
const ANCHOR_X = CANVAS_WIDTH - ANCHOR_OFFSET_FROM_RIGHT;
const ANCHOR_Y = 0;
const DRAG_ACTIVATION_DISTANCE_PX = 4;
const CLICK_SUPPRESSION_WINDOW_MS = 250;

function getCanvasBounds(width: number, height: number): RopeBounds {
  return {
    minX: 24,
    maxX: Math.max(24, width - 18),
    minY: ANCHOR_Y + 24,
    maxY: Math.max(ANCHOR_Y + 60, height - 30),
  };
}

function computeRestLength(viewportHeight: number, canvasHeight: number): number {
  const maxSafeLength = Math.max(150, canvasHeight - 105);
  return Math.round(Math.min(maxSafeLength, 265, Math.max(175, viewportHeight * 0.28)));
}

function drawPullCord(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  particles: RopeParticle[],
  anchorX: number,
  anchorY: number,
  isDark: boolean,
  isArmed: boolean,
): void {
  ctx.clearRect(0, 0, width, height);
  if (particles.length < 2) return;

  const traceRopePath = (offsetX: number, offsetY: number) => {
    const first = particles[0];
    const last = particles[particles.length - 1];
    if (!first || !last) return;
    ctx.beginPath();
    ctx.moveTo(first.x + offsetX, first.y + offsetY);
    for (let i = 1; i < particles.length - 1; i += 1) {
      const curr = particles[i];
      const next = particles[i + 1];
      if (!curr || !next) continue;
      const midX = (curr.x + next.x) * 0.5 + offsetX;
      const midY = (curr.y + next.y) * 0.5 + offsetY;
      ctx.quadraticCurveTo(curr.x + offsetX, curr.y + offsetY, midX, midY);
    }
    ctx.lineTo(last.x + offsetX, last.y + offsetY);
  };

  // Subtle ambient shadow behind rope
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4.6;
  ctx.strokeStyle = isDark ? "rgba(0, 0, 0, 0.45)" : "rgba(20, 18, 18, 0.14)";
  traceRopePath(3, 4);
  ctx.stroke();

  // Base braided textile cord
  ctx.lineWidth = 4.2;
  ctx.strokeStyle = isDark ? "#b4a390" : "#8d7b68";
  traceRopePath(0, 0);
  ctx.stroke();

  // Twisted highlight strand for textile texture
  ctx.lineWidth = 1.65;
  ctx.setLineDash([4.5, 4]);
  ctx.strokeStyle = isDark ? "#e2d6c6" : "#dfd3c5";
  traceRopePath(-0.5, 0);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Small brushed-brass ceiling escutcheon at anchor
  ctx.save();
  const capGrad = ctx.createLinearGradient(anchorX - 6, anchorY, anchorX + 6, anchorY);
  capGrad.addColorStop(0, "#7a5e3c");
  capGrad.addColorStop(0.5, "#d4b48c");
  capGrad.addColorStop(1, "#6b5030");
  ctx.fillStyle = capGrad;
  ctx.beginPath();
  ctx.roundRect(anchorX - 6, anchorY, 12, 4.5, [0, 0, 3, 3]);
  ctx.fill();
  ctx.restore();

  // Tactile brass collar + acorn/teardrop handle at rope tip
  const tip = particles[particles.length - 1];
  const prev = particles[particles.length - 2];
  if (!tip || !prev) return;
  const angle = Math.atan2(tip.x - prev.x, Math.max(4, tip.y - prev.y));

  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.rotate(-angle * 0.65);
  ctx.scale(1.22, 1.22);

  // Drop shadow for handle
  ctx.fillStyle = isDark ? "rgba(0, 0, 0, 0.5)" : "rgba(20, 18, 18, 0.22)";
  ctx.beginPath();
  ctx.ellipse(3, 14, 7.5, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Armed threshold subtle brass halo
  if (isArmed) {
    ctx.strokeStyle = isDark ? "rgba(232, 200, 150, 0.72)" : "rgba(164, 85, 44, 0.65)";
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.ellipse(0, 12.5, 10.5, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Brass ferrule collar
  const collarGrad = ctx.createLinearGradient(-4, 0, 4, 0);
  collarGrad.addColorStop(0, "#6d5232");
  collarGrad.addColorStop(0.45, "#dfbe95");
  collarGrad.addColorStop(1, "#5e4528");
  ctx.fillStyle = collarGrad;
  ctx.beginPath();
  ctx.roundRect(-3.6, -1.5, 7.2, 5.5, 2);
  ctx.fill();

  // Sculpted warm wood/bronze acorn pull body
  const bodyGrad = ctx.createRadialGradient(-2.4, 9, 1.5, 0, 13, 14);
  if (isDark) {
    bodyGrad.addColorStop(0, "#c89668");
    bodyGrad.addColorStop(0.55, "#834d28");
    bodyGrad.addColorStop(1, "#3b200f");
  } else {
    bodyGrad.addColorStop(0, "#b87a4b");
    bodyGrad.addColorStop(0.55, "#6e3d1d");
    bodyGrad.addColorStop(1, "#2f1708");
  }
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0, 3.5);
  ctx.bezierCurveTo(6.8, 4.5, 8.2, 13.5, 5.8, 19.5);
  ctx.quadraticCurveTo(0, 25.5, -5.8, 19.5);
  ctx.bezierCurveTo(-8.2, 13.5, -6.8, 4.5, 0, 3.5);
  ctx.closePath();
  ctx.fill();

  // Specular highlight ridge
  ctx.fillStyle = "rgba(255, 245, 232, 0.28)";
  ctx.beginPath();
  ctx.ellipse(-2.3, 11.5, 1.35, 5.2, 0.14, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function ThemePullCord() {
  const pathname = usePathname();
  const { mode, mounted, reducedMotion, toggleMode } = useTheme();
  const { activeOverlay } = useOverlay();

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const [pullState, setPullState] = useState<PullCordState>("resting");
  const pullStateRef = useRef<PullCordState>("resting");

  const particlesRef = useRef<RopeParticle[]>([]);
  const restLengthRef = useRef<number>(235);
  const canvasSizeRef = useRef<{ width: number; height: number }>({
    width: CANVAS_WIDTH,
    height: 440,
  });

  const dragTargetRef = useRef<DragTarget | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hasDraggedRef = useRef<boolean>(false);
  const suppressClickUntilRef = useRef<number>(0);
  const prevPathnameRef = useRef<string>(pathname);

  const rafIdRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const accumulatorRef = useRef<number>(0);
  const isVisibleRef = useRef<boolean>(true);
  const isDarkRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(false);

  const setPullStateSynced = useCallback((next: PullCordState) => {
    pullStateRef.current = next;
    setPullState(next);
  }, []);

  const syncHandleDom = useCallback(() => {
    const particles = particlesRef.current;
    const btn = buttonRef.current;
    if (!btn || particles.length < 2) return;

    const tip = particles[particles.length - 1];
    if (!tip) return;
    btn.style.transform = `translate3d(${tip.x.toFixed(1)}px, ${(tip.y + 10).toFixed(1)}px, 0)`;
    btn.dataset.anchorX = String(Math.round(ANCHOR_X));
    btn.dataset.anchorY = String(Math.round(ANCHOR_Y));
    btn.dataset.handleX = String(Math.round(tip.x));
    btn.dataset.handleY = String(Math.round(tip.y));
    btn.dataset.restY = String(Math.round(ANCHOR_Y + restLengthRef.current));
  }, []);

  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = canvasSizeRef.current;
    drawPullCord(
      ctx,
      width,
      height,
      particlesRef.current,
      ANCHOR_X,
      ANCHOR_Y,
      isDarkRef.current,
      pullStateRef.current === "armed",
    );
    syncHandleDom();
  }, [syncHandleDom]);

  const stopLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (rootRef.current) {
      rootRef.current.dataset.rafActive = "false";
    }
  }, []);

  const startLoop = useCallback(() => {
    if (rafIdRef.current !== null) return;
    lastFrameTimeRef.current = performance.now();
    accumulatorRef.current = 0;
    if (rootRef.current) {
      rootRef.current.dataset.rafActive = "true";
    }

    const tick = (now: number) => {
      if (!isVisibleRef.current) {
        stopLoop();
        return;
      }

      const rawDt = Math.max(0, (now - lastFrameTimeRef.current) / 1000);
      lastFrameTimeRef.current = now;
      const clampedDt = Math.min(rawDt, ROPE_CONFIG.maxDeltaSec);
      accumulatorRef.current += clampedDt;

      const restLen = restLengthRef.current;
      const particles = particlesRef.current;

      if (reducedMotionRef.current && dragTargetRef.current === null) {
        snapRopeToRest(particles, ANCHOR_X, ANCHOR_Y, restLen);
        renderFrame();
        setPullStateSynced("resting");
        stopLoop();
        return;
      }

      while (accumulatorRef.current >= ROPE_CONFIG.fixedTimestepSec) {
        const bounds = getCanvasBounds(canvasSizeRef.current.width, canvasSizeRef.current.height);
        stepRope(
          particles,
          ANCHOR_X,
          ANCHOR_Y,
          restLen,
          dragTargetRef.current,
          ROPE_CONFIG,
          bounds,
        );
        accumulatorRef.current -= ROPE_CONFIG.fixedTimestepSec;
      }

      renderFrame();

      if (
        dragTargetRef.current === null &&
        isRopeSettled(particles, ANCHOR_X, ANCHOR_Y, restLen, ROPE_CONFIG)
      ) {
        snapRopeToRest(particles, ANCHOR_X, ANCHOR_Y, restLen);
        renderFrame();
        setPullStateSynced("resting");
        stopLoop();
        return;
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [renderFrame, setPullStateSynced, stopLoop]);

  const cancelActiveGesture = useCallback(
    (snapImmediately: boolean) => {
      const btn = buttonRef.current;
      const pointerId = activePointerIdRef.current;
      const hadActivePointer = pointerId !== null;
      if (btn && pointerId !== null) {
        try {
          if (btn.hasPointerCapture(pointerId)) {
            btn.releasePointerCapture(pointerId);
          }
        } catch {
          // Ignore if pointer capture is already released
        }
      }

      activePointerIdRef.current = null;
      dragTargetRef.current = null;
      hasDraggedRef.current = false;
      if (hadActivePointer) {
        suppressClickUntilRef.current = performance.now() + CLICK_SUPPRESSION_WINDOW_MS;
      }

      if (snapImmediately || reducedMotionRef.current) {
        snapRopeToRest(particlesRef.current, ANCHOR_X, ANCHOR_Y, restLengthRef.current);
        renderFrame();
        setPullStateSynced("resting");
        stopLoop();
      } else if (pullStateRef.current !== "resting") {
        setPullStateSynced("settling");
        startLoop();
      }
    },
    [renderFrame, setPullStateSynced, startLoop, stopLoop],
  );

  // Resize & DPR setup
  useEffect(() => {
    const syncCanvasGeometry = () => {
      const root = rootRef.current;
      const canvas = canvasRef.current;
      if (!root || !canvas) return;

      const rect = root.getBoundingClientRect();
      const width = Math.max(CANVAS_WIDTH, Math.round(rect.width) || CANVAS_WIDTH);
      const height = Math.max(260, Math.round(rect.height) || 440);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvasSizeRef.current = { width, height };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      const nextRestLen = computeRestLength(window.innerHeight, height);
      restLengthRef.current = nextRestLen;

      if (window.innerWidth < 1024 && (activePointerIdRef.current !== null || pullStateRef.current !== "resting")) {
        cancelActiveGesture(true);
        return;
      }

      if (dragTargetRef.current !== null) {
        dragTargetRef.current = clampDragTarget(
          dragTargetRef.current,
          ANCHOR_X,
          ANCHOR_Y,
          nextRestLen,
          ROPE_CONFIG.maxStretchRatio,
          getCanvasBounds(width, height),
        );
      }

      if (particlesRef.current.length === 0 || pullStateRef.current === "resting") {
        particlesRef.current = createRope(ANCHOR_X, ANCHOR_Y, nextRestLen, ROPE_CONFIG.particleCount);
      }

      renderFrame();
    };

    syncCanvasGeometry();

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => syncCanvasGeometry())
        : null;
    if (resizeObserver && rootRef.current) {
      resizeObserver.observe(rootRef.current);
    }
    window.addEventListener("resize", syncCanvasGeometry, { passive: true });

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", syncCanvasGeometry);
    };
  }, [cancelActiveGesture, renderFrame]);

  // Cancel any active gesture synchronously on client-side route navigation
  useLayoutEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (activePointerIdRef.current !== null || pullStateRef.current !== "resting") {
        cancelActiveGesture(true);
      }
    }
  }, [pathname, cancelActiveGesture]);

  // Redraw when theme changes
  useEffect(() => {
    isDarkRef.current = mounted && mode === "dark";
    renderFrame();
  }, [mode, mounted, renderFrame]);

  // Pause & cancel when overlay opens
  useEffect(() => {
    if (activeOverlay !== "none") {
      cancelActiveGesture(false);
    }
  }, [activeOverlay, cancelActiveGesture]);

  // Handle reducedMotion changes mid-drag or settling
  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    if (reducedMotion && (activePointerIdRef.current !== null || pullStateRef.current !== "resting")) {
      cancelActiveGesture(true);
    }
  }, [reducedMotion, cancelActiveGesture]);

  // Visibility & IntersectionObserver pause
  useEffect(() => {
    const handleVisibilityChange = () => {
      isVisibleRef.current = document.visibilityState === "visible";
      if (!isVisibleRef.current) {
        cancelActiveGesture(true);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    const io =
      typeof IntersectionObserver !== "undefined" && rootRef.current
        ? new IntersectionObserver((entries) => {
            const visible = entries[0]?.isIntersecting ?? true;
            isVisibleRef.current = visible && document.visibilityState === "visible";
            if (!isVisibleRef.current) {
              stopLoop();
            }
          })
        : null;
    if (io && rootRef.current) {
      io.observe(rootRef.current);
    }

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      io?.disconnect();
      stopLoop();
    };
  }, [cancelActiveGesture, stopLoop]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (activeOverlay !== "none" || !isVisibleRef.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (activePointerIdRef.current !== null) return;

    activePointerIdRef.current = e.pointerId;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    hasDraggedRef.current = false;
    suppressClickUntilRef.current = 0;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors in synthetic test environments
    }

    const restY = ANCHOR_Y + restLengthRef.current;
    dragTargetRef.current = { x: ANCHOR_X, y: restY };
    setPullStateSynced("dragging");
    startLoop();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;

    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    if (Math.hypot(dx, dy) >= DRAG_ACTIVATION_DISTANCE_PX) {
      hasDraggedRef.current = true;
    }

    const restY = ANCHOR_Y + restLengthRef.current;
    const bounds = getCanvasBounds(canvasSizeRef.current.width, canvasSizeRef.current.height);
    const target: DragTarget = clampDragTarget(
      {
        x: ANCHOR_X + dx,
        y: restY + dy,
      },
      ANCHOR_X,
      ANCHOR_Y,
      restLengthRef.current,
      ROPE_CONFIG.maxStretchRatio,
      bounds,
    );
    dragTargetRef.current = target;

    const currentDisplacementY = Math.max(0, target.y - restY);
    if (
      pullStateRef.current === "dragging" &&
      currentDisplacementY >= ROPE_CONFIG.pullArmThresholdPx
    ) {
      setPullStateSynced("armed");
    } else if (
      pullStateRef.current === "armed" &&
      currentDisplacementY < ROPE_CONFIG.pullArmThresholdPx - ROPE_CONFIG.pullHysteresisPx
    ) {
      setPullStateSynced("dragging");
    }

    const isReduced =
      reducedMotion ||
      reducedMotionRef.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isReduced) {
      stepRope(
        particlesRef.current,
        ANCHOR_X,
        ANCHOR_Y,
        restLengthRef.current,
        dragTargetRef.current,
        ROPE_CONFIG,
        bounds,
      );
      renderFrame();
    } else {
      startLoop();
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;

    const wasArmed = pullStateRef.current === "armed";
    const wasDragged = hasDraggedRef.current;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    activePointerIdRef.current = null;
    dragTargetRef.current = null;
    hasDraggedRef.current = false;

    if (wasDragged) {
      suppressClickUntilRef.current = performance.now() + CLICK_SUPPRESSION_WINDOW_MS;
    }

    const isReduced =
      reducedMotion ||
      reducedMotionRef.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (wasArmed) {
      toggleMode();
      setPullStateSynced(isReduced ? "resting" : "released");
    } else {
      setPullStateSynced(isReduced ? "resting" : "settling");
    }

    if (isReduced) {
      snapRopeToRest(particlesRef.current, ANCHOR_X, ANCHOR_Y, restLengthRef.current);
      renderFrame();
      stopLoop();
    } else {
      startLoop();
    }
  };

  const handlePointerCancel = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    cancelActiveGesture(false);
  };

  const handleLostPointerCapture = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    cancelActiveGesture(false);
  };

  const handleClick = (e: ReactMouseEvent<HTMLButtonElement>) => {
    // Keyboard Enter/Space always fires click with detail === 0; never suppress keyboard activation
    if (e.detail !== 0 && performance.now() <= suppressClickUntilRef.current) {
      suppressClickUntilRef.current = 0;
      e.preventDefault();
      return;
    }
    suppressClickUntilRef.current = 0;

    toggleMode();
    const isReduced =
      reducedMotion ||
      reducedMotionRef.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isReduced) {
      snapRopeToRest(particlesRef.current, ANCHOR_X, ANCHOR_Y, restLengthRef.current);
      renderFrame();
      setPullStateSynced("resting");
      stopLoop();
    } else {
      applyRopeImpulse(particlesRef.current, 1.4, 4.2);
      setPullStateSynced("settling");
      startLoop();
    }
  };

  const isDark = mounted && mode === "dark";

  return (
    <div
      ref={rootRef}
      className={styles.cordRoot}
      data-pull-cord-root="true"
      data-raf-active="false"
    >
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <button
        ref={buttonRef}
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label="Toggle light and dark theme"
        title="Pull cord downward or press Enter/Space to switch theme"
        className={styles.handleButton}
        data-pull-cord-handle="true"
        data-pull-state={pullState}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onLostPointerCapture={handleLostPointerCapture}
        onClick={handleClick}
      />
    </div>
  );
}
