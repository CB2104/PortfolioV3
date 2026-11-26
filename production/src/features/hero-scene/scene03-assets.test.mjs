import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { projectSourcePointToScene } from "./scene-frame-transform.ts";
import { countSceneTargets, createSceneOneParticleBuffers, createSceneParticleTargets, mapHeroSceneTargets } from "./engine/hero-scene-assets.ts";
import { createStableSceneMapping } from "./scene-transition-motion.ts";

const readJson = (path) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), "utf8"));
const sceneOne = readJson("../../../public/scene01/points.json");
const sceneTwo = readJson("../../../public/scene03/points.json");

test("Logical Scene 02 keeps original coordinates and restores the generator grid", () => {
  const historical = readJson("./__fixtures__/scene02-before-harmonization.json");
  assert.equal(sceneTwo.sets.person.length, 9707);
  assert.equal(sceneTwo.sets.desk.length, 2053);
  const expectedSizes = [1.6, 2.6, 3.7, 4.9, 6.1].map((size) => size * sceneTwo.pitch / 8);
  assert.deepEqual(sceneTwo.sizes, expectedSizes);
  for (const group of ["person", "desk"]) {
    const current = new Map(sceneTwo.sets[group].map(([x, y, diameter]) => [x + "," + y, diameter]));
    for (const [x, y, diameter] of historical.sets[group]) {
      assert.equal(current.get(x + "," + y), expectedSizes[historical.sizes.indexOf(diameter)]);
    }
  }
});

test("Logical Scene 03 (/scene-p3c) preserves every approved destination and fits the enlarged Hero pool", async () => {
  const sceneThree = readJson("../../../public/scene-p3c/points.json");
  const capacity = countSceneTargets(sceneThree);
  assert.deepEqual([sceneThree.width, sceneThree.height, sceneThree.pitch, sceneThree.sizes.length, capacity],
    [1198, 1313, 8, 5, 16_722]);
  assert.deepEqual(Object.values(sceneThree.sets).map((points) => points.length), [8_211, 4_967, 3_544]);

  const sceneOneBuffers = createSceneOneParticleBuffers(sceneOne, capacity);
  assert.equal(sceneOneBuffers.positions.length, capacity * 3);
  assert.equal(sceneOneBuffers.diameters.filter((diameter) => diameter > 0).length, 11_434);
  const map = async (positions, targets) => createStableSceneMapping(positions, targets);
  const twoTargets = createSceneParticleTargets(sceneTwo).map(({ x, y, ...target }) => ({
    ...target,
    ...projectSourcePointToScene({ x, y }, sceneTwo.width, sceneTwo.height, { x: 627, y: 627 }, 2, 2.42, 700 / 767),
  }));
  const twoMapping = await mapHeroSceneTargets(sceneOneBuffers, twoTargets, map);
  assert.equal(new Set(twoMapping).size, 11_760);
  assert.ok(twoMapping.every((slot) => slot < capacity));

  const sceneTwoBuffers = { positions: new Float32Array(capacity * 3), diameters: new Float32Array(capacity) };
  twoTargets.forEach(({ x, y, diameter }, index) => {
    const slot = twoMapping[index];
    sceneTwoBuffers.positions.set([x, y, 0], slot * 3);
    sceneTwoBuffers.diameters[slot] = diameter;
  });

  const coordinates = new Set();
  const threeTargets = createSceneParticleTargets(sceneThree, true).map(({ x, y, ...target }) => {
    assert.ok(x >= 0 && x < sceneThree.width && y >= 0 && y < sceneThree.height);
    assert.equal((x - 4) % sceneThree.pitch, 0);
    assert.equal((y - 4) % sceneThree.pitch, 0);
    assert.ok(sceneThree.sizes.includes(target.diameter));
    coordinates.add(y * sceneThree.width + x);
    return { ...target, x: (2 * x - sceneThree.width) / sceneThree.height, y: 1 - 2 * y / sceneThree.height };
  });
  assert.equal(coordinates.size, capacity);
  const threeMapping = await mapHeroSceneTargets(sceneTwoBuffers, threeTargets, map);
  assert.equal(threeMapping.length, capacity);
  assert.equal(new Set(threeMapping).size, capacity);
  assert.ok(threeMapping.every((slot) => slot >= 0 && slot < capacity));
  assert.equal(threeMapping.filter((slot) => sceneTwoBuffers.diameters[slot] === 0).length, 4_962);
});
