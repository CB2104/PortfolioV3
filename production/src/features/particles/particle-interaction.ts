/** Shared interaction in normalized image units, independent of rendering. */
export type ParticlePoint = Readonly<{ x: number; y: number }>;
export const particleInteractionConfig = {
  radius: 0.14,
  strength: 0.055,
  maxDisplacement: 0.065,
  returnStartMs: 650,
  restAfterMs: 2000,
  followMs: 100,
} as const;

export function createParticleInteraction(count: number, centerYDirection: -1 | 1 = -1) {
  const desired = new Float32Array(count * 2);
  const current = new Float32Array(count * 2);
  let lastMove = 0;
  let lastFrame = 0;
  let active = false;

  function reset(): void {
    desired.fill(0);
    current.fill(0);
    lastMove = 0;
    lastFrame = 0;
    active = false;
  }

  // Preserve a displayed pose when adopting an existing particle buffer.
  function seed(positions: Float32Array, rest: Float32Array, scale: number): void {
    reset();
    for (let i = 0; i < count; i++) {
      current[i * 2] = (positions[i * 3] - rest[i * 3]) / scale;
      current[i * 2 + 1] = (positions[i * 3 + 1] - rest[i * 3 + 1]) / scale;
    }
    desired.set(current);
  }

  function moveMany(rest: Float32Array, diameters: Float32Array, contacts: readonly ParticlePoint[], scale: number, now: number): boolean {
    if (!contacts.length || !Number.isFinite(scale) || scale <= 0) return false;
    const { radius, strength, maxDisplacement } = particleInteractionConfig;
    const radiusSquared = radius * radius;
    let hit = false;
    for (let i = 0; i < count; i++) {
      if (diameters[i] <= 0) continue;
      const p = i * 3;
      const j = i * 2;
      let impulseX = 0;
      let impulseY = 0;
      let affected = false;
      for (const contact of contacts) {
        const dx = (rest[p] - contact.x) / scale;
        const dy = (rest[p + 1] - contact.y) / scale;
        const distanceSquared = dx * dx + dy * dy;
        if (distanceSquared >= radiusSquared) continue;
        affected = true;
        const distance = Math.sqrt(distanceSquared);
        const impulse = (1 - distance / radius) ** 2 * strength;
        impulseX += (distance > 0.0001 ? dx / distance : 0.7) * impulse;
        impulseY += (distance > 0.0001 ? dy / distance : centerYDirection * 0.7) * impulse;
      }
      if (!affected) continue;
      hit = true;
      const nextX = current[j] + impulseX;
      const nextY = current[j + 1] + impulseY;
      const length = Math.hypot(nextX, nextY);
      const limit = length > maxDisplacement ? maxDisplacement / length : 1;
      desired[j] = nextX * limit;
      desired[j + 1] = nextY * limit;
    }
    if (hit) {
      lastMove = now;
      if (!active) lastFrame = now;
      active = true;
    }
    return hit;
  }

  function move(rest: Float32Array, diameters: Float32Array, x: number, y: number, scale: number, now: number): boolean {
    return moveMany(rest, diameters, [{ x, y }], scale, now);
  }

  /** Writes absolute positions from rest + offset. Returns false at exact rest. */
  function advance(now: number, positions: Float32Array, rest: Float32Array, scale: number): boolean {
    if (!active) return false;
    const elapsed = Math.max(0, now - lastMove);
    const { returnStartMs, restAfterMs, followMs } = particleInteractionConfig;
    if (elapsed >= restAfterMs) {
      positions.set(rest);
      reset();
      return false;
    }
    const progress = Math.max(0, Math.min(1, (elapsed - returnStartMs) / (restAfterMs - returnStartMs)));
    const remaining = 1 - progress * progress * (3 - 2 * progress);
    const follow = Math.max(0, Math.min(1, (now - lastFrame) / followMs));
    lastFrame = now;
    for (let i = 0; i < count; i++) {
      const j = i * 2;
      const p = i * 3;
      current[j] += (desired[j] * remaining - current[j]) * follow;
      current[j + 1] += (desired[j + 1] * remaining - current[j + 1]) * follow;
      positions[p] = rest[p] + current[j] * scale;
      positions[p + 1] = rest[p + 1] + current[j + 1] * scale;
      positions[p + 2] = rest[p + 2];
    }
    return true;
  }

  return { move, moveMany, advance, reset, seed };
}
