import type { HeroSceneNumber } from "../scene-transition-motion";

import {
  copySceneTransitionSchedules,
  type SceneTransitionScheduleBuffers,
} from "./hero-scene-schedules";

export type HeroSceneParticleBuffers = {
  positions: Float32Array;
  diameters: Float32Array;
};

type RegisteredScene = {
  buffers: HeroSceneParticleBuffers;
  schedules: SceneTransitionScheduleBuffers;
};

export type ActiveHeroSceneTransition = {
  fromScene: HeroSceneNumber;
  toScene: HeroSceneNumber;
  from: HeroSceneParticleBuffers;
  to: HeroSceneParticleBuffers;
  schedules: SceneTransitionScheduleBuffers;
};

export function createHeroSceneTransitionController(pointCount: number) {
  const scenes: Partial<Record<HeroSceneNumber, RegisteredScene>> = {};

  // Snapshots reutilizables de la escena origen.
  const from: HeroSceneParticleBuffers = {
    positions: new Float32Array(pointCount * 3),
    diameters: new Float32Array(pointCount),
  };

  // Schedules activos, reutilizados entre transiciones.
  const schedules: SceneTransitionScheduleBuffers = {
    starts: new Float32Array(pointCount),
    ends: new Float32Array(pointCount),
    drifts: new Float32Array(pointCount),
    sides: new Int8Array(pointCount),
  };

  let current: ActiveHeroSceneTransition | null = null;

  function registerScene(
    scene: HeroSceneNumber,
    buffers: HeroSceneParticleBuffers,
    sceneSchedules: SceneTransitionScheduleBuffers,
  ): void {
    if (
      buffers.positions.length !== pointCount * 3 ||
      buffers.diameters.length !== pointCount ||
      sceneSchedules.starts.length !== pointCount ||
      sceneSchedules.ends.length !== pointCount ||
      sceneSchedules.drifts.length !== pointCount ||
      sceneSchedules.sides.length !== pointCount
    ) {
      throw new Error(`Buffers o schedules inválidos para Scene 0${scene}`);
    }

    scenes[scene] = {
      buffers,
      schedules: sceneSchedules,
    };
  }

  function begin(
    fromScene: HeroSceneNumber,
    toScene: HeroSceneNumber,
    currentBuffers: HeroSceneParticleBuffers,
  ): boolean {
    if (current !== null) return false;

    const target = scenes[toScene];

    if (!target) return false;

    if (
      currentBuffers.positions.length !== pointCount * 3 ||
      currentBuffers.diameters.length !== pointCount
    ) {
      throw new Error("Los buffers actuales tienen un tamaño incompatible");
    }

    // Capturar exactamente el estado visible de origen.
    from.positions.set(currentBuffers.positions);
    from.diameters.set(currentBuffers.diameters);

    // Activar el schedule de la escena destino.
    copySceneTransitionSchedules(target.schedules, schedules);

    current = {
      fromScene,
      toScene,
      from,
      to: target.buffers,
      schedules,
    };

    return true;
  }

  function finish(currentBuffers: HeroSceneParticleBuffers): {
    scene: HeroSceneNumber;
    rest: HeroSceneParticleBuffers;
  } | null {
    const transition = current;

    if (!transition) return null;

    // Aplicar exactamente el estado final.
    currentBuffers.positions.set(transition.to.positions);

    currentBuffers.diameters.set(transition.to.diameters);

    current = null;

    return {
      scene: transition.toScene,
      rest: transition.to,
    };
  }

  function cancel(): void {
    current = null;
  }

  return {
    get current(): ActiveHeroSceneTransition | null {
      return current;
    },

    registerScene,
    begin,
    finish,
    cancel,
  };
}
