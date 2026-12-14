/**
 * Pure geometry helpers for scroll-driven journey progress and chapter selection.
 * Supports arbitrary chapter counts (N >= 1).
 */

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function computeSectionProgress(
  sectionTop: number,
  sectionHeight: number,
  viewportHeight: number,
): number {
  const anchorY = viewportHeight * 0.42;
  const scrollable = Math.max(1, sectionHeight - viewportHeight * 0.55);
  const traveled = anchorY - sectionTop;
  return clamp01(traveled / scrollable);
}

/**
 * Selects the active chapter index based on which chapter's focal point is
 * nearest to the viewport focal band (default ~38% from top).
 */
export function selectActiveChapterIndex(
  chapterTops: readonly number[],
  chapterHeights: readonly number[],
  viewportHeight: number,
): number {
  if (chapterTops.length === 0) return 0;
  const focalY = viewportHeight * 0.38;

  let bestIndex = 0;
  let bestDistance = Infinity;

  for (let i = 0; i < chapterTops.length; i++) {
    const top = chapterTops[i] ?? 0;
    const height = chapterHeights[i] ?? 0;
    const center = top + height * 0.38;
    const dist = Math.abs(center - focalY);
    if (dist < bestDistance) {
      bestDistance = dist;
      bestIndex = i;
    }
  }

  return bestIndex;
}

/**
 * Computes mechanical rewind disc rotation (approx 2 full turns = 720deg across section).
 */
export function computeRewindAngleDeg(progress: number): number {
  return clamp01(progress) * 720;
}
