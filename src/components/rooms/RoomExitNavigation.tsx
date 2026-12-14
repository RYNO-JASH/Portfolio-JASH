"use client";

import type { MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import type { DisciplineDoor, DisciplineSlug } from "@/data/doors";
import { BackToDoors } from "@/components/transitions/BackToDoors";
import { isModifiedNavigationClick } from "@/lib/transitions/doorTransition";
import { useDoorTransition } from "@/providers/DoorTransitionProvider";
import styles from "./DisciplineRoom.module.css";

interface RoomExitNavigationProps {
  currentSlug: DisciplineSlug;
  nextDoor: DisciplineDoor;
}

export function RoomExitNavigation({
  currentSlug,
  nextDoor,
}: RoomExitNavigationProps) {
  const { startDoorEntry } = useDoorTransition();

  const handleNextClick = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (isModifiedNavigationClick(event)) return;
    event.preventDefault();
    startDoorEntry(nextDoor, {
      sourceEl: null,
      triggerFocusEl: event.currentTarget,
    });
  };

  return (
    <nav className={styles.exitNav} aria-label="Discipline room navigation">
      <BackToDoors doorSlug={currentSlug} className={styles.exitBackLink} />

      <Link
        href={nextDoor.slug}
        className={styles.nextRoomLink}
        data-next-discipline={nextDoor.id}
        onClick={handleNextClick}
      >
        <span className={`mono ${styles.nextRoomLabel}`}>NEXT DISCIPLINE</span>
        <span className={styles.nextRoomTitle}>{nextDoor.title} →</span>
      </Link>
    </nav>
  );
}
