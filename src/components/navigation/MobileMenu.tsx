"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_CONFIG } from "@/data/siteConfig";
import { AccessibleDialog } from "@/components/ui/AccessibleDialog";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import {
  getDisciplineByPathname,
  isModifiedNavigationClick,
} from "@/lib/transitions/doorTransition";
import { useDoorTransition } from "@/providers/DoorTransitionProvider";
import { LiveClock } from "./LiveClock";
import styles from "./MobileMenu.module.css";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenContact: () => void;
}

export function MobileMenu({
  isOpen,
  onClose,
  onOpenContact,
}: MobileMenuProps) {
  const pathname = usePathname();
  const { startDoorEntry } = useDoorTransition();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <AccessibleDialog
      id="mobile-menu"
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Navigation menu"
      initialFocusRef={closeButtonRef}
      disableAutoRestoreFocus
      className={styles.overlay}
      panelClassName={`shell ${styles.inner}`}
    >
      <div className={styles.topRow}>
        <span className={styles.signature}>
          <span aria-hidden="true">✦</span>
          <span>{SITE_CONFIG.signature}</span>
        </span>
        <button
          ref={closeButtonRef}
          type="button"
          className={styles.closeButton}
          onClick={onClose}
          aria-label="Close navigation menu"
        >
          <span aria-hidden="true">✕</span>
          <span>CLOSE</span>
        </button>
      </div>

      <nav className={styles.navBody} aria-label="Mobile navigation">
        <ul className={styles.linkList}>
          {SITE_CONFIG.navigation.map((item, index) => {
            const num = `0${index + 1}`;
            const active =
              item.kind !== "modal" &&
              (item.id === "home"
                ? pathname === "/home" || pathname === "/"
                : pathname === item.href);

            if (item.kind === "modal") {
              return (
                <li key={item.id} className={styles.linkItem}>
                  <button
                    type="button"
                    className={styles.linkRow}
                    onClick={onOpenContact}
                  >
                    <span className={`mono ${styles.linkNum}`}>{num}</span>
                    <span className={styles.linkLabel}>{item.label}</span>
                  </button>
                </li>
              );
            }

            return (
              <li key={item.id} className={styles.linkItem}>
                <Link
                  href={item.href}
                  className={`${styles.linkRow} ${active ? styles.linkRowActive : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={(event) => {
                    onClose();
                    const discipline = getDisciplineByPathname(item.href);
                    if (!discipline || pathname === item.href) return;
                    if (isModifiedNavigationClick(event)) return;
                    event.preventDefault();
                    startDoorEntry(discipline, {
                      sourceEl: null,
                      bypassModalGuard: true,
                    });
                  }}
                >
                  <span className={`mono ${styles.linkNum}`}>{num}</span>
                  <span className={styles.linkLabel}>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className={styles.footerRow}>
        <LiveClock variant="inline" />
        <div className={styles.footerActions}>
          <ThemeToggle />
          <button
            type="button"
            className={`mono ${styles.contactAction}`}
            onClick={onOpenContact}
          >
            CONTACT →
          </button>
        </div>
      </div>
    </AccessibleDialog>
  );
}
