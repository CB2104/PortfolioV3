import { describe, expect, it } from "vitest";
import { countSceneTargets, createSceneOneParticleBuffers, createSceneParticleTargets, getSecondaryScenePosterSources, mapHeroSceneTargets } from "./hero-scene-assets";
import { createSceneTargetSchedules } from "./hero-scene-schedules";
import { createStableSceneMapping } from "../scene-transition-motion";
import { writeHeroSceneTransitionPoints } from "./hero-scene-transition";

describe("secondary scene poster selection", () => {
  it("selecciona solamente los pósteres móviles", () => {
    expect(getSecondaryScenePosterSources(true)).toEqual([
      "/scene03/mobile.png",
      "/scene-p3c/mobile.png",
    ]);
  });

  it("selecciona solamente los pósteres desktop", () => {
    expect(getSecondaryScenePosterSources(false)).toEqual([
      "/scene03/desktop.png",
      "/scene-p3c/desktop.png",
    ]);
  });
});

describe("Scene 03 transition preparation", () => {
  it("prioriza el escritorio tanto en el mapeo como en la secuencia", () => {
    const targets = createSceneParticleTargets({
      width: 1254, height: 1254, sizes: [3.4],
      sets: { person: [[10, 20, 3.4]], desk: [[30, 40, 3.4]] },
    }, true);
    expect(targets.map((target) => target.group)).toEqual(["desk", "person"]);
    const schedules = createSceneTargetSchedules(new Int32Array([0, 1]), targets, 3, true);
    expect(schedules.ends[0]).toBeLessThan(schedules.starts[1] + 0.5);
    expect(schedules.ends[2]).toBeGreaterThan(0);
  });

  it("reserves inactive slots for extra regional destinations and fades them in and out in place", async () => {
    const sourceData = { width: 10, height: 10, sizes: [2, 4], points: [[5, 5, 2]] as [number, number, number][] };
    const source = createSceneOneParticleBuffers(sourceData, 4);
    expect([...source.diameters]).toEqual([4, 0, 0, 0]);
    const targetData = { width: 10, height: 10, sizes: [2, 4], sets: {
      person: [[1, 2, 4]] as [number, number, number][], desk: [], dashboard: [[2, 1, 2]] as [number, number, number][],
    } };
    expect(countSceneTargets(targetData)).toBe(2);
    const targets = createSceneParticleTargets(targetData, true);
    expect(targets.map(({ group }) => group)).toEqual(["desk", "person"]);
    const mapping = await mapHeroSceneTargets(source, targets, async (p, t) => createStableSceneMapping(p, t));
    expect([...mapping]).toEqual([0, 1]);
    const to = { positions: new Float32Array([2, 1, 0, 1, 2, 0, 0, 0, 0, 0, 0, 0]), diameters: new Float32Array([2, 4, 0, 0]) };
    const schedules = createSceneTargetSchedules(mapping, targets, 4, true);
    const current = { positions: source.positions.slice(), diameters: source.diameters.slice() };
    for (const [from, destination] of [[source, to], [to, source]]) {
      writeHeroSceneTransitionPoints({ progress: 0.5, slotCount: 2, current, from, to: destination, schedules });
      expect([...current.positions.slice(3, 6)]).toEqual([1, 2, 0]);
      expect(current.diameters[1]).toBeGreaterThan(0);
      expect(current.diameters[1]).toBeLessThan(4);
      expect([...current.diameters.slice(2)]).toEqual([0, 0]);
      expect(current.positions.every(Number.isFinite)).toBe(true);
      writeHeroSceneTransitionPoints({ progress: 1, slotCount: 2, current, from, to: destination, schedules });
      expect([...current.diameters]).toEqual([...destination.diameters]);
    }
  });
});
