import type { Color, InstancedBufferAttribute, ShaderMaterial } from "three";

import { writeArenaTransitionPoint } from "../scene-transition-motion";

import type { SceneTransitionScheduleBuffers } from "./hero-scene-schedules";

type ParticleBuffers = {
  positions: Float32Array;
  diameters: Float32Array;
};

type TransitionPointsOptions = {
  progress: number;
  slotCount: number;
  current: ParticleBuffers;
  from: ParticleBuffers;
  to: ParticleBuffers;
  schedules: SceneTransitionScheduleBuffers;
};

type TransitionAppearanceOptions = {
  progress: number;

  background: {
    current: Color;
    from: Color;
    to: Color;
  };

  dots: {
    current: Color;
    from: Color;
    to: Color;
  };

  material: ShaderMaterial;
  positionAttribute: InstancedBufferAttribute;
  diameterAttribute: InstancedBufferAttribute;
};

/**
 * Escribe las posiciones y diámetros de una transición.
 *
 * Los arrays de `current` son mutables y pertenecen al
 * renderer. La función no crea buffers nuevos.
 */
export function writeHeroSceneTransitionPoints({
  progress,
  slotCount,
  current,
  from,
  to,
  schedules,
}: TransitionPointsOptions): void {
  const { positions, diameters } = current;

  for (let pointIndex = 0; pointIndex < slotCount; pointIndex += 1) {
    const positionOffset = pointIndex * 3;
    const fromDiameter = from.diameters[pointIndex];
    const toDiameter = to.diameters[pointIndex];
    if (fromDiameter === 0 && toDiameter === 0) continue;

    // Slots visible at only one endpoint grow or fade in place.
    const fromPositions = fromDiameter > 0 ? from.positions : to.positions;
    const toPositions = toDiameter > 0 ? to.positions : from.positions;

    writeArenaTransitionPoint(
      positions,
      diameters,
      pointIndex,

      fromPositions[positionOffset],
      fromPositions[positionOffset + 1],
      fromDiameter,

      toPositions[positionOffset],
      toPositions[positionOffset + 1],
      toDiameter,

      progress,

      schedules.starts[pointIndex],
      schedules.ends[pointIndex],
      fromDiameter > 0 && toDiameter > 0 ? schedules.drifts[pointIndex] : 0,

      schedules.sides[pointIndex] === -1 ? -1 : 1,
    );
  }
}

/**
 * Interpola los colores y notifica a Three.js que
 * los buffers de partículas deben actualizarse.
 */
export function applyHeroSceneTransitionAppearance({
  progress,
  background,
  dots,
  material,
  positionAttribute,
  diameterAttribute,
}: TransitionAppearanceOptions): void {
  background.current.lerpColors(background.from, background.to, progress);

  dots.current.lerpColors(dots.from, dots.to, progress);

  material.uniforms.uDotColor.value = dots.current;

  positionAttribute.needsUpdate = true;
  diameterAttribute.needsUpdate = true;
}
