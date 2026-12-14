"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_CONFIG, type NavItem } from "@/data/siteConfig";
import {
  getDisciplineByPathname,
  isModifiedNavigationClick,
} from "@/lib/transitions/doorTransition";
import { useDoorTransition } from "@/providers/DoorTransitionProvider";
import styles from "./SiteHeader.module.css";

interface DesktopNavigationProps {
  onOpenContact: () => void;
}

export function DesktopNavigation({ onOpenContact }: DesktopNavigationProps) {
  const pathname = usePathname();
  const { startDoorEntry } = useDoorTransition();

  const isActive = (item: NavItem): boolean => {
    if (item.kind === "modal") return false;
    if (item.id === "home") return pathname === "/home" || pathname === "/";
    return pathname === item.href;
  };

  return (
    <nav className={styles.desktopNav} aria-label="Primary">
      <ul className={styles.navList}>
        {SITE_CONFIG.navigation.map((item) => {
          const active = isActive(item);
          if (item.kind === "modal") {
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={styles.navLink}
                  onClick={onOpenContact}
                >
                  {item.label}
                </button>
              </li>
            );
          }

          return (
            <li key={item.id}>
              <Link
                href={item.href}
                className={`${styles.navLink} ${active ? styles.navLinkActive : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={(event) => {
                  const discipline = getDisciplineByPathname(item.href);
                  if (!discipline || pathname === item.href) return;
                  if (isModifiedNavigationClick(event)) return;
                  event.preventDefault();
                  startDoorEntry(discipline, { triggerFocusEl: event.currentTarget });
                }}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
