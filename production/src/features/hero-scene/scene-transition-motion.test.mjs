import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { createParticleInteraction } from "../particles/particle-interaction.ts";
import {
  advanceVisibleElapsedMs,
  createStableSceneMapping,
  getNextSceneNumber,
  getPreviousSceneNumber,
  getSceneCopyWeights,
  getSceneCycleDuration,
  getSceneCount,
  getSceneTransitionProgress,
  getTransitionSchedule,
  getSequenceProgress,
  SCENE_HOLD_MS,
  SCENE_TRANSITION_INTERVAL_MS,
  SCENE_TRANSITION_MS,
  writeArenaTransitionPoint,
} from "./scene-transition-motion.ts";

test("the next transition starts six seconds after the prior one and lasts 1.2 seconds", () => {
  assert.equal(SCENE_TRANSITION_INTERVAL_MS, 6000);
  assert.equal(SCENE_TRANSITION_MS, 1200);
  assert.equal(SCENE_HOLD_MS, 4800);
  assert.equal(getSceneTransitionProgress(4799), 0);
  assert.equal(getSceneTransitionProgress(4800), 0);
  assert.equal(getSceneTransitionProgress(5400), 0.5);
  assert.equal(getSceneTransitionProgress(6000), 1);
});

test("the cycle includes Scene 03 and degrades to two scenes when Scene 03 is unavailable", () => {
  assert.equal(getNextSceneNumber(1, true), 2);
  assert.equal(getNextSceneNumber(2, true), 3);
  assert.equal(getNextSceneNumber(3, true), 1);
  assert.equal(getNextSceneNumber(1, false), 2);
  assert.equal(getNextSceneNumber(2, false), 1);
  assert.equal(getSceneCount(true), 3);
  assert.equal(getSceneCount(false), 2);
  assert.equal(getSceneCycleDuration(3), 18_000);
  assert.equal(getSequenceProgress(9_000, 3), 0.5);
});

test("previous scene wraps and respects the available scenes", () => {
  assert.equal(getPreviousSceneNumber(1, true), 3);
  assert.equal(getPreviousSceneNumber(3, true), 2);
  assert.equal(getPreviousSceneNumber(2, true), 1);
  assert.equal(getPreviousSceneNumber(1, false), 2);
  assert.equal(getPreviousSceneNumber(2, false), 1);
});

test("Hero applies the same hit radius and displacement policy to each scene at fixed framing", () => {
  const engine = readFileSync(new URL("./engine/createHeroSceneEngine.ts", import.meta.url), "utf8");
  const adapter = readFileSync(new URL("./engine/hero-particle-hover.ts", import.meta.url), "utf8");
  // Exercise the production expressions without importing Three or constructing a DOM.
  const expression = engine.match(/function hoverScale\(\): number\s*\{\s*return\s+([^;]+);/)?.[1];
  const conversion = adapter.match(/return\s+([^;]+);/)?.[1];
  assert.ok(expression && conversion);
  const getHoverSceneScale = runInNewContext(`(cameraHeight, aspect, zoom) => ${conversion}`);
  for (const activeSceneNumber of [1, 2, 3]) {
    const scale = runInNewContext(expression, {
      getHoverSceneScale, activeSceneNumber,
      CAMERA_HEIGHT: 2.42, currentStageAspect: 1, currentFrameTransform: { zoom: 1 },
    });
    const interaction = createParticleInteraction(4);
    const rest = new Float32Array([0, 0, 0, 0.37, 0, 0, 0.38, 0, 0, 0, 0, 0]);
    const positions = rest.slice();
    const diameters = new Float32Array([1, 1, 1, 0]);
    for (let now = 100; now <= 500; now += 100) {
      assert.equal(interaction.move(rest, diameters, 0, 0, scale, now), true);
      interaction.advance(now + 100, positions, rest, scale);
    }
    assert.ok(positions[3] > rest[3], `Scene ${activeSceneNumber} hit inside the historical radius`);
    assert.deepEqual(positions.slice(6), rest.slice(6));
    assert.ok(Math.abs(Math.hypot(positions[0], positions[1]) - 0.17303) < 1e-6);
    interaction.advance(1600, positions, rest, scale);
    assert.ok(Math.hypot(positions[0], positions[1]) < 0.17303);
    const recovering = positions.slice();
    assert.equal(interaction.moveMany(rest, diameters, [{ x: 0, y: 0 }, { x: 0.2, y: 0 }], scale, 1600), true);
    interaction.advance(1600, positions, rest, scale);
    assert.deepEqual(positions, recovering);
    assert.equal(interaction.advance(3600, positions, rest, scale), false);
    assert.deepEqual(positions, rest);
  }
});

test("title, description, and counter share the same clamped three-scene weights", () => {
  assert.deepEqual(getSceneCopyWeights(2, 3, 0), { 1: 0, 2: 1, 3: 0 });
  assert.deepEqual(getSceneCopyWeights(2, 3, 0.44), { 1: 0, 2: 0.5, 3: 0.5 });
  assert.deepEqual(getSceneCopyWeights(3, 1, 1), { 1: 1, 2: 0, 3: 0 });
  assert.deepEqual(getSceneCopyWeights(3, 1, -1), { 1: 0, 2: 0, 3: 1 });
});

test("offscreen and paused time does not advance the sequence", () => {
  assert.equal(advanceVisibleElapsedMs(2500, 1000, false, false), 2500);
  assert.equal(advanceVisibleElapsedMs(2500, 1000, true, true), 2500);
  assert.equal(advanceVisibleElapsedMs(2500, 1000, true, false), 3500);
});

test("scene targets map to unique nearby source particles in stable order", () => {
  const origins = new Float32Array([
    0, 0, 0,
    0.1, 0, 0,
    0.2, 0, 0,
    0.3, 0, 0,
  ]);
  const targets = [
    { x: 0.29, y: 0, group: "person" },
    { x: 0.04, y: 0, group: "desk" },
    { x: 0.18, y: 0, group: "desk" },
  ];

  const first = createStableSceneMapping(origins, targets, 0.05);
  const second = createStableSceneMapping(origins, targets, 0.05);
  assert.deepEqual([...first], [...second]);
  assert.equal(new Set(first).size, targets.length);
  assert.deepEqual([...first], [3, 0, 2]);
});

test("spatial matching finds the nearest unused source when a target is outside the first cells", () => {
  const origins = new Float32Array([
    0, 0, 0,
    0.1, 0, 0,
    0.2, 0, 0,
  ]);

  assert.deepEqual(
    [...createStableSceneMapping(origins, [{ x: 4.8, y: 0, group: "desk" }], 0.05)],
    [2],
  );
});

test("face particles begin before the desk and schedules stay deterministic", () => {
  const first = getTransitionSchedule("person", 0.4);
  const again = getTransitionSchedule("person", 0.4);
  const desk = getTransitionSchedule("desk", 0.4);
  assert.deepEqual(first, again);
  assert.ok(first.start < desk.start);
  assert.ok(first.end < desk.end);
});

test("arena motion preserves the visible start and lands exactly on its target", () => {
  const positions = new Float32Array(3);
  const diameters = new Float32Array(1);
  const write = (progress) => writeArenaTransitionPoint(
    positions,
    diameters,
    0,
    -0.4,
    0.2,
    1.6,
    0.7,
    -0.3,
    3.7,
    progress,
    0.1,
    0.9,
    0.18,
    -1,
  );

  write(0);
  assert.ok(Math.abs(positions[0] + 0.4) < 1e-6);
  assert.ok(Math.abs(positions[1] - 0.2) < 1e-6);
  assert.equal(positions[2], 0);
  assert.ok(Math.abs(diameters[0] - 1.6) < 1e-6);

  write(0.5);
  assert.notEqual(positions[1], 0.2);

  write(1);
  assert.ok(Math.abs(positions[0] - 0.7) < 1e-6);
  assert.ok(Math.abs(positions[1] + 0.3) < 1e-6);
  assert.equal(positions[2], 0);
  assert.ok(Math.abs(diameters[0] - 3.7) < 1e-6);
});
