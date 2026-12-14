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
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { hasTransitionInertOwner } from "@/lib/isolation/backgroundInert";
import { MobileMenu } from "@/components/navigation/MobileMenu";
import { ContactPlaceholderModal } from "@/components/contact/ContactPlaceholderModal";
import { AbilityCardModal } from "@/components/ability-card/AbilityCardModal";

export type OverlayType = "none" | "menu" | "contact" | "ability-card";

interface OverlayContextValue {
  activeOverlay: OverlayType;
  openOverlay: (type: Exclude<OverlayType, "none">, triggerEl?: HTMLElement | null) => void;
  transitionOverlay: (type: Exclude<OverlayType, "none">) => void;
  closeOverlay: () => void;
}

const OverlayContext = createContext<OverlayContextValue | null>(null);

export function OverlayProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { lockScroll, unlockScroll } = useSmoothScroll();
  const [overlayState, setOverlayState] = useState<{
    type: OverlayType;
    path: string;
  }>({ type: "none", path: pathname });

  const activeOverlay: OverlayType =
    overlayState.path === pathname ? overlayState.type : "none";

  const activeOverlayRef = useRef<OverlayType>("none");
  const returnFocusTargetRef = useRef<HTMLElement | null>(null);
  const prevOverlayRef = useRef<OverlayType>("none");
  const restoreFocusRafRef = useRef<number | null>(null);

  const cancelPendingFocusRestore = useCallback(() => {
    if (restoreFocusRafRef.current !== null) {
      window.cancelAnimationFrame(restoreFocusRafRef.current);
      restoreFocusRafRef.current = null;
    }
  }, []);

  const openOverlay = useCallback(
    (type: Exclude<OverlayType, "none">, triggerEl?: HTMLElement | null) => {
      if (hasTransitionInertOwner()) return;
      cancelPendingFocusRestore();
      setOverlayState((current) => {
        const currentActive = current.path === pathname ? current.type : "none";
        if (currentActive === "none") {
          returnFocusTargetRef.current =
            triggerEl ??
            (document.activeElement instanceof HTMLElement ? document.activeElement : null);
        }
        return { type, path: pathname };
      });
    },
    [cancelPendingFocusRestore, pathname],
  );

  const transitionOverlay = useCallback(
    (type: Exclude<OverlayType, "none">) => {
      cancelPendingFocusRestore();
      setOverlayState({ type, path: pathname });
    },
    [cancelPendingFocusRestore, pathname],
  );

  const closeOverlay = useCallback(() => {
    setOverlayState({ type: "none", path: pathname });
  }, [pathname]);

  // Permanently clear obsolete overlay state when navigating away so returning
  // via browser Back/Forward never reactivates an old overlay.
  useEffect(() => {
    const clearObsolete = () => {
      setOverlayState((current) =>
        current.path !== pathname || current.type !== "none"
          ? { type: "none", path: pathname }
          : current,
      );
    };

    const rafId = window.requestAnimationFrame(() => {
      setOverlayState((current) =>
        current.path !== pathname ? { type: "none", path: pathname } : current,
      );
    });

    window.addEventListener("popstate", clearObsolete);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("popstate", clearObsolete);
    };
  }, [pathname]);

  useEffect(() => {
    activeOverlayRef.current = activeOverlay;

    if (activeOverlay !== "none") {
      cancelPendingFocusRestore();
      lockScroll("overlay-controller");
    } else {
      unlockScroll("overlay-controller");
      if (prevOverlayRef.current !== "none") {
        const target = returnFocusTargetRef.current;
        returnFocusTargetRef.current = null;
        if (target && document.contains(target)) {
          restoreFocusRafRef.current = window.requestAnimationFrame(() => {
            restoreFocusRafRef.current = null;
            if (activeOverlayRef.current === "none" && document.contains(target)) {
              target.focus();
            }
          });
        }
      }
    }
    prevOverlayRef.current = activeOverlay;
  }, [activeOverlay, cancelPendingFocusRestore, lockScroll, unlockScroll]);

  useEffect(() => {
    return () => {
      cancelPendingFocusRestore();
    };
  }, [cancelPendingFocusRestore]);

  const value = useMemo<OverlayContextValue>(
    () => ({
      activeOverlay,
      openOverlay,
      transitionOverlay,
      closeOverlay,
    }),
    [activeOverlay, openOverlay, transitionOverlay, closeOverlay],
  );

  return (
    <OverlayContext.Provider value={value}>
      {children}

      <div id="overlay-root">
        <MobileMenu
          isOpen={activeOverlay === "menu"}
          onClose={closeOverlay}
          onOpenContact={() => transitionOverlay("contact")}
        />
        <ContactPlaceholderModal
          isOpen={activeOverlay === "contact"}
          onClose={closeOverlay}
        />
        <AbilityCardModal
          isOpen={activeOverlay === "ability-card"}
          onClose={closeOverlay}
        />
      </div>
    </OverlayContext.Provider>
  );
}

export function useOverlay(): OverlayContextValue {
  const ctx = useContext(OverlayContext);
  if (!ctx) {
    throw new Error("useOverlay must be used within an OverlayProvider");
  }
  return ctx;
}
