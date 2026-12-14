import type { DisciplineSlug } from "@/data/doors";

export const DOOR_REVEAL_EVENT = "jash-door-reveal";

let pendingDoorRevealSlug: DisciplineSlug | null = null;

export function requestDoorReveal(slug: DisciplineSlug): void {
  pendingDoorRevealSlug = slug;
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<{ slug: DisciplineSlug }>(DOOR_REVEAL_EVENT, {
        detail: { slug },
      }),
    );
  }
}

export function consumePendingDoorReveal(): DisciplineSlug | null {
  const slug = pendingDoorRevealSlug;
  pendingDoorRevealSlug = null;
  return slug;
}

export function clearPendingDoorReveal(): void {
  pendingDoorRevealSlug = null;
}
