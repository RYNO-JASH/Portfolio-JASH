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
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { useTheme } from "@/providers/ThemeProvider";

interface SmoothScrollContextValue {
  isLocked: boolean;
  lockScroll: (id: string) => void;
  unlockScroll: (id: string) => void;
  scrollToTop: () => void;
  scrollToTarget: (target: string | HTMLElement) => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue | null>(null);

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const { reducedMotion } = useTheme();
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const rafRef = useRef<number | null>(null);
  const locksRef = useRef<Set<string>>(new Set());
  const [isLocked, setIsLocked] = useState(false);

  const syncLockState = useCallback(() => {
    const locked = locksRef.current.size > 0;
    setIsLocked(locked);
    document.documentElement.classList.toggle("lenis-stopped", locked);
    if (locked) {
      lenisRef.current?.stop();
    } else {
      lenisRef.current?.start();
    }
  }, []);

  useEffect(() => {
    const activeLocks = locksRef.current;

    if (reducedMotion) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lenisRef.current?.destroy();
      lenisRef.current = null;
      // Preserve active scroll-lock class even when switching to reduced motion
      document.documentElement.classList.toggle("lenis-stopped", activeLocks.size > 0);
      return;
    }

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    if (activeLocks.size > 0) {
      lenis.stop();
      document.documentElement.classList.add("lenis-stopped");
    }

    const raf = (time: number) => {
      lenis.raf(time);
      rafRef.current = window.requestAnimationFrame(raf);
    };
    rafRef.current = window.requestAnimationFrame(raf);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lenis.destroy();
      lenisRef.current = null;
      // Only remove lenis-stopped if no active overlay locks remain
      if (activeLocks.size === 0) {
        document.documentElement.classList.remove("lenis-stopped");
      }
    };
  }, [reducedMotion]);

  useEffect(() => {
    lenisRef.current?.resize();
  }, [pathname]);

  const lockScroll = useCallback(
    (id: string) => {
      if (!locksRef.current.has(id)) {
        locksRef.current.add(id);
        syncLockState();
      }
    },
    [syncLockState],
  );

  const unlockScroll = useCallback(
    (id: string) => {
      if (locksRef.current.delete(id)) {
        syncLockState();
      }
    },
    [syncLockState],
  );

  const scrollToTop = useCallback(() => {
    if (lenisRef.current && !reducedMotion) {
      lenisRef.current.scrollTo(0);
    } else {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [reducedMotion]);

  const scrollToTarget = useCallback(
    (target: string | HTMLElement) => {
      if (lenisRef.current && !reducedMotion) {
        lenisRef.current.scrollTo(target);
      } else if (typeof target === "string") {
        const el = document.querySelector(target);
        if (el instanceof HTMLElement) {
          el.scrollIntoView({ behavior: "auto" });
        }
      } else {
        target.scrollIntoView({ behavior: "auto" });
      }
    },
    [reducedMotion],
  );

  const value = useMemo<SmoothScrollContextValue>(
    () => ({
      isLocked,
      lockScroll,
      unlockScroll,
      scrollToTop,
      scrollToTarget,
    }),
    [isLocked, lockScroll, unlockScroll, scrollToTop, scrollToTarget],
  );

  return (
    <SmoothScrollContext.Provider value={value}>{children}</SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll(): SmoothScrollContextValue {
  const ctx = useContext(SmoothScrollContext);
  if (!ctx) {
    throw new Error("useSmoothScroll must be used within a SmoothScrollProvider");
  }
  return ctx;
}
