"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import {
  acquireBackgroundInert,
  releaseBackgroundInert,
} from "@/lib/isolation/backgroundInert";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement,
  );
}

interface AccessibleDialogProps {
  id: string;
  isOpen: boolean;
  onClose: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  initialFocusRef?: RefObject<HTMLElement | null>;
  returnFocusRef?: RefObject<HTMLElement | null>;
  disableAutoRestoreFocus?: boolean;
  closeOnBackdropClick?: boolean;
  className?: string;
  panelClassName?: string;
  children: ReactNode;
}

/**
 * Reusable accessible modal dialog with:
 * - Background `inert` isolation on #app-shell
 * - Tab / Shift+Tab focus containment
 * - Escape-to-close
 * - Background scroll locking via SmoothScrollProvider
 * - Deterministic initial focus & focus restoration
 */
export function AccessibleDialog({
  id,
  isOpen,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  initialFocusRef,
  returnFocusRef,
  disableAutoRestoreFocus = false,
  closeOnBackdropClick = false,
  className,
  panelClassName,
  children,
}: AccessibleDialogProps) {
  const { lockScroll, unlockScroll } = useSmoothScroll();
  const panelRef = useRef<HTMLDivElement>(null);
  const fallbackFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const explicitReturnTarget = returnFocusRef?.current ?? null;
    if (!explicitReturnTarget) {
      fallbackFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }

    const ownerId = `dialog:${id}`;
    acquireBackgroundInert(ownerId);
    lockScroll(id);

    const panel = panelRef.current;
    const focusTimer = window.requestAnimationFrame(() => {
      if (initialFocusRef?.current) {
        initialFocusRef.current.focus();
      } else if (panel) {
        const focusables = getFocusableElements(panel);
        if (focusables[0]) {
          focusables[0].focus();
        } else {
          panel.focus();
        }
      }
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === "Tab" && panel) {
        const focusables = getFocusableElements(panel);
        if (focusables.length === 0) {
          event.preventDefault();
          panel.focus();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (!panel.contains(active)) {
          event.preventDefault();
          first?.focus();
          return;
        }

        if (event.shiftKey) {
          if (active === first || active === panel) {
            event.preventDefault();
            last?.focus();
          }
        } else if (active === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      releaseBackgroundInert(ownerId);
      unlockScroll(id);

      if (!disableAutoRestoreFocus) {
        const restoreTarget = explicitReturnTarget ?? fallbackFocusRef.current;
        if (restoreTarget && document.contains(restoreTarget)) {
          restoreTarget.focus();
        }
      }
    };
  }, [
    disableAutoRestoreFocus,
    id,
    initialFocusRef,
    isOpen,
    lockScroll,
    returnFocusRef,
    unlockScroll,
  ]);

  if (!isOpen) return null;

  return (
    <div
      className={className}
      onClick={(event) => {
        if (closeOnBackdropClick && event.target === event.currentTarget) {
          onCloseRef.current();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        tabIndex={-1}
        className={panelClassName}
      >
        {children}
      </div>
    </div>
  );
}
