import { describe, expect, it } from "vitest";
import { createHeroSceneTransitionController, type HeroSceneParticleBuffers } from "./hero-scene-transition-controller";
import type { SceneTransitionScheduleBuffers } from "./hero-scene-schedules";

function buffers(positions: number[], diameters: number[]): HeroSceneParticleBuffers {
  return {
    positions: new Float32Array(positions),
    diameters: new Float32Array(diameters),
  };
}

function schedules(): SceneTransitionScheduleBuffers {
  return {
    starts: new Float32Array([1, 2]),
    ends: new Float32Array([3, 4]),
    drifts: new Float32Array([5, 6]),
    sides: new Int8Array([-1, 1]),
  };
}

describe("createHeroSceneTransitionController", () => {
  it("no inicia una transición hacia una escena no registrada", () => {
    const controller = createHeroSceneTransitionController(2);
    const current = buffers([0, 0, 0, 1, 1, 0], [1, 1]);

    expect(controller.begin(1, 2, current)).toBe(false);
    expect(controller.current).toBeNull();
  });

  it("captura el origen, activa los schedules y finaliza en el destino", () => {
    const controller = createHeroSceneTransitionController(2);
    const current = buffers([0, 0, 0, 1, 1, 0], [1, 2]);
    const target = buffers([4, 5, 0, 6, 7, 0], [3, 4]);
    controller.registerScene(2, target, schedules());

    expect(controller.begin(1, 2, current)).toBe(true);
    expect(Array.from(controller.current!.from.positions)).toEqual([0, 0, 0, 1, 1, 0]);
    expect(Array.from(controller.current!.schedules.starts)).toEqual([1, 2]);
    current.positions[0] = 999;
    expect(controller.current!.from.positions[0]).toBe(0);

    const result = controller.finish(current);
    expect(result?.scene).toBe(2);
    expect(result?.rest).toBe(target);
    expect(Array.from(current.positions)).toEqual(Array.from(target.positions));
    expect(Array.from(current.diameters)).toEqual(Array.from(target.diameters));
    expect(controller.current).toBeNull();
  });

  it("impide transiciones simultáneas y permite reiniciar tras cancelar", () => {
    const controller = createHeroSceneTransitionController(2);
    const current = buffers([0, 0, 0, 1, 1, 0], [1, 2]);
    const target = buffers([4, 5, 0, 6, 7, 0], [3, 4]);
    controller.registerScene(2, target, schedules());

    expect(controller.begin(1, 2, current)).toBe(true);
    expect(controller.begin(1, 2, current)).toBe(false);
    controller.cancel();
    expect(controller.current).toBeNull();
    expect(controller.begin(1, 2, current)).toBe(true);
  });

  it("rechaza buffers de longitud incompatible", () => {
    const controller = createHeroSceneTransitionController(2);
    const invalid = buffers([0, 0, 0], [1]);
    expect(() => controller.registerScene(2, invalid, schedules())).toThrow();
  });
});
