export type SceneTransitionGroup = "person" | "desk" | "extra";
export type HeroSceneNumber = 1 | 2 | 3;

export type SceneTransitionTarget = {
  x: number;
  y: number;
  group: Exclude<SceneTransitionGroup, "extra">;
};

export type TransitionSchedule = {
  start: number;
  end: number;
  drift: number;
  side: -1 | 1;
};

export const SCENE_TRANSITION_MS = 1200;
export const SCENE_TRANSITION_INTERVAL_MS = 6000;
export const SCENE_HOLD_MS = SCENE_TRANSITION_INTERVAL_MS - SCENE_TRANSITION_MS;
export const SCENE_CYCLE_MS = SCENE_TRANSITION_INTERVAL_MS * 2;

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

function smoothStep01(value: number) {
  const progress = clamp01(value);
  return progress * progress * (3 - 2 * progress);
}

export function advanceVisibleElapsedMs(
  elapsedMs: number,
  deltaMs: number,
  isVisible: boolean,
  isPaused: boolean,
) {
  if (!isVisible || isPaused || !Number.isFinite(deltaMs)) return elapsedMs;
  return elapsedMs + Math.max(0, deltaMs);
}

export function getSceneTransitionProgress(elapsedMs: number) {
  return clamp01((elapsedMs - SCENE_HOLD_MS) / SCENE_TRANSITION_MS);
}

export function getNextSceneNumber(
  sceneNumber: HeroSceneNumber,
  hasSceneThree: boolean,
): HeroSceneNumber {
  if (sceneNumber === 1) return 2;
  if (sceneNumber === 2 && hasSceneThree) return 3;
  return 1;
}

export function getPreviousSceneNumber(
  sceneNumber: HeroSceneNumber,
  hasSceneThree: boolean,
): HeroSceneNumber {
  if (sceneNumber === 1) return hasSceneThree ? 3 : 2;
  if (sceneNumber === 3) return 2;
  return 1;
}

export function getSceneCount(hasSceneThree: boolean): 2 | 3 {
  return hasSceneThree ? 3 : 2;
}

export function getSceneCycleDuration(sceneCount: 2 | 3) {
  return SCENE_TRANSITION_INTERVAL_MS * sceneCount;
}

export function getSequenceProgress(elapsedMs: number, sceneCount: 2 | 3 = 2) {
  return clamp01(elapsedMs / getSceneCycleDuration(sceneCount));
}

export function getSceneCopyWeights(
  from: HeroSceneNumber,
  to: HeroSceneNumber,
  progress: number,
): Record<HeroSceneNumber, number> {
  const weights: Record<HeroSceneNumber, number> = { 1: 0, 2: 0, 3: 0 };
  if (from === to) {
    weights[from] = 1;
    return weights;
  }

  const amount = smoothStep01((clamp01(progress) - 0.18) / 0.52);
  weights[from] = 1 - amount;
  weights[to] = amount;
  return weights;
}

export function getTransitionSchedule(
  group: SceneTransitionGroup,
  stableRandom: number,
): TransitionSchedule {
  const random = clamp01(stableRandom);

  if (group === "person") {
    return {
      start: random * 0.045,
      end: 0.66 + random * 0.08,
      drift: 0.07 + random * 0.11,
      side: random < 0.5 ? -1 : 1,
    };
  }

  if (group === "desk") {
    return {
      start: 0.3 + random * 0.1,
      end: 0.9 + random * 0.1,
      drift: 0.08 + random * 0.14,
      side: random < 0.5 ? -1 : 1,
    };
  }

  return {
    start: 0.08 + random * 0.16,
    end: 0.72 + random * 0.2,
    drift: 0.05 + random * 0.12,
    side: random < 0.5 ? -1 : 1,
  };
}

function cellKey(x: number, y: number) {
  return `${x},${y}`;
}

/**
 * Assigns each destination to one distinct nearby source point. Targets are
 * processed in their supplied order, so callers can prioritize the face
 * before the desk. A spatial hash keeps the mapping practical for the Hero.
 */
export function createStableSceneMapping(
  sourcePositions: Float32Array,
  targets: readonly SceneTransitionTarget[],
  cellSize = 0.04,
) {
  const sourceCount = Math.floor(sourcePositions.length / 3);
  if (targets.length > sourceCount) {
    throw new RangeError("Scene 02 has more targets than Scene 01 source points.");
  }
  if (!(cellSize > 0)) {
    throw new RangeError("The mapping cell size must be greater than zero.");
  }

  const cells = new Map<string, number[]>();
  let minCellX = Number.POSITIVE_INFINITY;
  let maxCellX = Number.NEGATIVE_INFINITY;
  let minCellY = Number.POSITIVE_INFINITY;
  let maxCellY = Number.NEGATIVE_INFINITY;

  for (let sourceIndex = 0; sourceIndex < sourceCount; sourceIndex += 1) {
    const positionOffset = sourceIndex * 3;
    const cellX = Math.floor(sourcePositions[positionOffset] / cellSize);
    const cellY = Math.floor(sourcePositions[positionOffset + 1] / cellSize);
    minCellX = Math.min(minCellX, cellX);
    maxCellX = Math.max(maxCellX, cellX);
    minCellY = Math.min(minCellY, cellY);
    maxCellY = Math.max(maxCellY, cellY);

    const key = cellKey(cellX, cellY);
    const cell = cells.get(key);
    if (cell) cell.push(sourceIndex);
    else cells.set(key, [sourceIndex]);
  }

  const sourceAssigned = new Uint8Array(sourceCount);
  const targetToSource = new Int32Array(targets.length);
  for (let targetIndex = 0; targetIndex < targets.length; targetIndex += 1) {
    const target = targets[targetIndex];
    const targetCellX = Math.floor(target.x / cellSize);
    const targetCellY = Math.floor(target.y / cellSize);
    const fractionalX = target.x / cellSize - targetCellX;
    const fractionalY = target.y / cellSize - targetCellY;
    const maxSearchRadius = Math.max(
      Math.abs(targetCellX - minCellX),
      Math.abs(targetCellX - maxCellX),
      Math.abs(targetCellY - minCellY),
      Math.abs(targetCellY - maxCellY),
    ) + 1;
    let closestSource = -1;
    let closestDistanceSquared = Number.POSITIVE_INFINITY;

    for (let radius = 0; radius <= maxSearchRadius; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          if (
            radius > 0
            && Math.abs(offsetX) !== radius
            && Math.abs(offsetY) !== radius
          ) {
            continue;
          }

          const cell = cells.get(
            cellKey(targetCellX + offsetX, targetCellY + offsetY),
          );
          if (!cell) continue;

          for (const sourceIndex of cell) {
            if (sourceAssigned[sourceIndex]) continue;
            const positionOffset = sourceIndex * 3;
            const dx = sourcePositions[positionOffset] - target.x;
            const dy = sourcePositions[positionOffset + 1] - target.y;
            const distanceSquared = dx * dx + dy * dy;
            if (
              distanceSquared < closestDistanceSquared
              || (
                distanceSquared === closestDistanceSquared
                && sourceIndex < closestSource
              )
            ) {
              closestSource = sourceIndex;
              closestDistanceSquared = distanceSquared;
            }
          }
        }
      }

      const nearestOutsideCell = Math.min(
        radius + fractionalX,
        radius + 1 - fractionalX,
        radius + fractionalY,
        radius + 1 - fractionalY,
      ) * cellSize;
      if (
        closestSource >= 0
        && closestDistanceSquared <= nearestOutsideCell * nearestOutsideCell
      ) {
        break;
      }
    }

    if (closestSource < 0) {
      throw new Error(`No unassigned source point remains for target ${targetIndex}.`);
    }

    sourceAssigned[closestSource] = 1;
    targetToSource[targetIndex] = closestSource;
  }

  return targetToSource;
}

export function writeArenaTransitionPoint(
  positions: Float32Array,
  diameters: Float32Array,
  pointIndex: number,
  fromX: number,
  fromY: number,
  fromDiameter: number,
  toX: number,
  toY: number,
  toDiameter: number,
  progress: number,
  start: number,
  end: number,
  drift: number,
  side: -1 | 1,
) {
  const localProgress = clamp01((progress - start) / Math.max(0.0001, end - start));
  const easedProgress = smoothStep01(localProgress);
  const dx = toX - fromX;
  const dy = toY - fromY;
  const distance = Math.hypot(dx, dy);
  const lateralOffset = Math.sin(Math.PI * localProgress) * drift * side;
  const positionOffset = pointIndex * 3;

  positions[positionOffset] = fromX + dx * easedProgress
    + (distance > 0.000001 ? (-dy / distance) * lateralOffset : lateralOffset);
  positions[positionOffset + 1] = fromY + dy * easedProgress
    + (distance > 0.000001 ? (dx / distance) * lateralOffset : 0);
  positions[positionOffset + 2] = 0;
  diameters[pointIndex] = fromDiameter
    + (toDiameter - fromDiameter) * easedProgress;
}
