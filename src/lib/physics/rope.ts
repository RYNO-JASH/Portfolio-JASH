export interface RopeParticle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  fixed: boolean;
}

export interface RopeConfig {
  particleCount: number;
  constraintIterations: number;
  fixedTimestepSec: number;
  maxDeltaSec: number;
  gravityPxPerSec2: number;
  damping: number;
  maxStretchRatio: number;
  settleVelocityThreshold: number;
  settleDisplacementThreshold: number;
  pullArmThresholdPx: number;
  pullHysteresisPx: number;
}

export const ROPE_CONFIG: RopeConfig = {
  particleCount: 20,
  constraintIterations: 12,
  fixedTimestepSec: 1 / 60,
  maxDeltaSec: 0.05,
  gravityPxPerSec2: 1200,
  damping: 0.93,
  maxStretchRatio: 1.45,
  settleVelocityThreshold: 0.08,
  settleDisplacementThreshold: 1.0,
  pullArmThresholdPx: 44,
  pullHysteresisPx: 6,
};

export interface DragTarget {
  x: number;
  y: number;
}

export interface RopeBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * Creates a vertical hanging rope with particle 0 fixed at the ceiling anchor.
 */
export function createRope(
  anchorX: number,
  anchorY: number,
  restLength: number,
  particleCount: number = ROPE_CONFIG.particleCount,
): RopeParticle[] {
  const count = Math.max(4, particleCount);
  const segLen = restLength / (count - 1);
  const particles: RopeParticle[] = [];

  for (let i = 0; i < count; i += 1) {
    const x = anchorX;
    const y = anchorY + i * segLen;
    particles.push({
      x,
      y,
      prevX: x,
      prevY: y,
      fixed: i === 0,
    });
  }

  return particles;
}

/**
 * Clamps a drag coordinate so the handle never exceeds maximum stretch from the anchor.
 */
export function clampDragTarget(
  target: DragTarget,
  anchorX: number,
  anchorY: number,
  restLength: number,
  maxStretchRatio: number = ROPE_CONFIG.maxStretchRatio,
  bounds?: RopeBounds,
): DragTarget {
  const dx = target.x - anchorX;
  const dy = Math.max(0, target.y - anchorY);
  const maxDist = restLength * maxStretchRatio;
  const dist = Math.hypot(dx, dy);

  let nextX = anchorX + dx;
  let nextY = anchorY + dy;

  if (dist > maxDist && dist > 0) {
    const scale = maxDist / dist;
    nextX = anchorX + dx * scale;
    nextY = anchorY + dy * scale;
  }

  if (bounds) {
    nextX = Math.min(bounds.maxX, Math.max(bounds.minX, nextX));
    nextY = Math.min(bounds.maxY, Math.max(bounds.minY, nextY));
  }

  return { x: nextX, y: nextY };
}

/**
 * Advances the Verlet rope simulation by one fixed timestep.
 */
export function stepRope(
  particles: RopeParticle[],
  anchorX: number,
  anchorY: number,
  restLength: number,
  dragTarget: DragTarget | null,
  config: RopeConfig = ROPE_CONFIG,
  bounds?: RopeBounds,
): void {
  const count = particles.length;
  if (count < 2) return;

  const dtSq = config.fixedTimestepSec * config.fixedTimestepSec;
  const gravityStep = config.gravityPxPerSec2 * dtSq;
  const segLen = restLength / (count - 1);

  // 1. Verlet integration
  for (let i = 0; i < count; i += 1) {
    const p = particles[i];
    if (!p || p.fixed) continue;

    const vx = (p.x - p.prevX) * config.damping;
    const vy = (p.y - p.prevY) * config.damping;

    p.prevX = p.x;
    p.prevY = p.y;
    p.x += vx;
    p.y += vy + gravityStep;
  }

  const clampedDrag = dragTarget
    ? clampDragTarget(dragTarget, anchorX, anchorY, restLength, config.maxStretchRatio, bounds)
    : null;

  // 2. Iterative distance constraint solving
  const first = particles[0];
  const last = particles[count - 1];
  if (!first || !last) return;

  for (let iter = 0; iter < config.constraintIterations; iter += 1) {
    first.x = anchorX;
    first.y = anchorY;

    if (clampedDrag) {
      last.x = clampedDrag.x;
      last.y = clampedDrag.y;
    }

    for (let i = 0; i < count - 1; i += 1) {
      const a = particles[i];
      const b = particles[i + 1];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1e-6) continue;

      const diff = (dist - segLen) / dist;
      const aPinned = a.fixed || (clampedDrag !== null && i === count - 1);
      const bPinned = b.fixed || (clampedDrag !== null && i + 1 === count - 1);

      if (aPinned && bPinned) continue;

      if (aPinned) {
        b.x -= dx * diff;
        b.y -= dy * diff;
      } else if (bPinned) {
        a.x += dx * diff;
        a.y += dy * diff;
      } else {
        const half = diff * 0.5;
        a.x += dx * half;
        a.y += dy * half;
        b.x -= dx * half;
        b.y -= dy * half;
      }
    }
  }

  // Final pin enforcement
  first.x = anchorX;
  first.y = anchorY;
  if (clampedDrag) {
    last.x = clampedDrag.x;
    last.y = clampedDrag.y;
    last.prevX = clampedDrag.x;
    last.prevY = clampedDrag.y;
  }
}

/**
 * Applies a subtle velocity impulse to the lower half of the rope.
 */
export function applyRopeImpulse(
  particles: RopeParticle[],
  impulseX: number,
  impulseY: number,
): void {
  const count = particles.length;
  for (let i = 1; i < count; i += 1) {
    const p = particles[i];
    if (!p) continue;
    const weight = i / (count - 1);
    p.prevX -= impulseX * weight;
    p.prevY -= impulseY * weight;
  }
}

/**
 * Immediately resets all particles to their vertical resting positions.
 */
export function snapRopeToRest(
  particles: RopeParticle[],
  anchorX: number,
  anchorY: number,
  restLength: number,
): void {
  const count = particles.length;
  if (count < 2) return;
  const segLen = restLength / (count - 1);
  for (let i = 0; i < count; i += 1) {
    const p = particles[i];
    if (!p) continue;
    p.x = anchorX;
    p.y = anchorY + i * segLen;
    p.prevX = p.x;
    p.prevY = p.y;
  }
}

/**
 * Returns true when all particles have negligible velocity and rest near the plumb line.
 */
export function isRopeSettled(
  particles: RopeParticle[],
  anchorX: number,
  anchorY: number,
  restLength: number,
  config: RopeConfig = ROPE_CONFIG,
): boolean {
  const count = particles.length;
  if (count < 2) return true;
  const segLen = restLength / (count - 1);

  for (let i = 1; i < count; i += 1) {
    const p = particles[i];
    if (!p) continue;
    const vx = Math.abs(p.x - p.prevX);
    const vy = Math.abs(p.y - p.prevY);
    if (vx > config.settleVelocityThreshold || vy > config.settleVelocityThreshold) {
      return false;
    }

    const restY = anchorY + i * segLen;
    if (
      Math.abs(p.x - anchorX) > config.settleDisplacementThreshold ||
      Math.abs(p.y - restY) > 12
    ) {
      return false;
    }
  }

  return true;
}
