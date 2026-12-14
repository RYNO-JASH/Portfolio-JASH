"use client";

import { useRef, type CSSProperties, type MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import type { DisciplineDoor } from "@/data/doors";
import { isModifiedNavigationClick } from "@/lib/transitions/doorTransition";
import { useDoorTransition } from "@/providers/DoorTransitionProvider";
import { DoorHardware } from "./DoorHardware";
import styles from "./ArchitecturalDoor.module.css";

interface ArchitecturalDoorProps {
  door: DisciplineDoor;
  isActive?: boolean;
  isDimmed?: boolean;
  onActivate?: (id: DisciplineDoor["id"]) => void;
  onDeactivate?: () => void;
  tabIndex?: number;
}

export function ArchitecturalDoor({
  door,
  isActive = false,
  isDimmed = false,
  onActivate,
  onDeactivate,
  tabIndex,
}: ArchitecturalDoorProps) {
  const { startDoorEntry } = useDoorTransition();
  const casingRef = useRef<HTMLDivElement>(null);

  const leafStyle = {
    "--door-color": door.color,
    "--door-color-dark": door.colorDark,
  } as CSSProperties;

  const handleDoorClick = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (isModifiedNavigationClick(event)) return;
    event.preventDefault();
    startDoorEntry(door, {
      sourceEl: casingRef.current,
      triggerFocusEl: event.currentTarget,
      initialLeafAngleDeg: isActive ? -11 : 0,
    });
  };

  return (
    <div
      className={styles.doorWrapper}
      data-door-id={door.id}
      data-active={isActive ? "true" : "false"}
      data-dimmed={isDimmed ? "true" : "false"}
      onMouseEnter={() => onActivate?.(door.id)}
      onMouseLeave={() => onDeactivate?.()}
    >
      <div ref={casingRef} className={styles.casing}>
        <span className={styles.plinthLeft} aria-hidden="true" />
        <span className={styles.plinthRight} aria-hidden="true" />

        <div className={styles.recess}>
          <Link
            href={door.slug}
            tabIndex={tabIndex}
            className={styles.leafLink}
            style={leafStyle}
            data-door-leaf="true"
            aria-label={`${door.title} — ${door.eyebrow}. Enter discipline room`}
            onFocus={() => onActivate?.(door.id)}
            onBlur={() => onDeactivate?.()}
            onClick={handleDoorClick}
          >
            <div className={styles.leafFrontFace}>
              <div className={styles.flutes} aria-hidden="true" />
              <div className={styles.innerArchBevel} aria-hidden="true" />

              <div className={styles.plaque}>
                <span className={styles.plaqueText}>{door.plaqueTitle}</span>
              </div>

              <span className={styles.enterPill} aria-hidden="true">
                Click to enter
              </span>
            </div>

            <DoorHardware />
          </Link>
        </div>
      </div>
      <div className={styles.thresholdShadow} aria-hidden="true" />
    </div>
  );
}
