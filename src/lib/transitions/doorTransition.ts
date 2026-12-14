import type { MouseEvent as ReactMouseEvent } from "react";
import { DISCIPLINE_DOORS, type DisciplineDoor, type DisciplineSlug } from "@/data/doors";

export const DOOR_TRANSITION_TIMING = {
  handleTurnMs: 180,
  doorOpenMs: 560,
  approachMs: 420,
  revealMs: 340,
  navColorCoverMs: 260,
  returnCoverMs: 260,
  returnRevealMs: 320,
  transitionFallbackBufferMs: 180,
  navigationTimeoutMs: 3200,
} as const;

export type TransitionPhase =
  | "idle"
  | "preparing"
  | "handle-turn"
  | "door-opening"
  | "approaching"
  | "navigating"
  | "revealing"
  | "return-preparing"
  | "return-covering"
  | "return-navigating"
  | "return-revealing"
  | "complete";

export type TransitionDirection = "entry" | "return";

export interface SourceDoorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function getDisciplineByPathname(pathname: string): DisciplineDoor | null {
  return DISCIPLINE_DOORS.find((door) => door.slug === pathname) ?? null;
}

export function getDisciplineBySlugSafe(slug: DisciplineSlug): DisciplineDoor {
  const found = DISCIPLINE_DOORS.find((door) => door.id === slug);
  return found ?? DISCIPLINE_DOORS[0]!;
}

export function isModifiedNavigationClick(
  event: ReactMouseEvent<HTMLAnchorElement>,
): boolean {
  return (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0 ||
    (event.currentTarget.target !== "" && event.currentTarget.target !== "_self")
  );
}
