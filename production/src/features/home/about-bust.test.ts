import { describe, expect, it } from "vitest";
import { decodeAboutBust, decodeAboutPhotoTone } from "./about-bust-asset";
import { createAboutBustFixture } from "./about-bust-fixture";
import { ABOUT_BLENDER_CAMERA, ABOUT_BLENDER_GAZES, decodeAboutBustSurface } from "./about-bust-blender";
import {
  ABOUT_STACKED_GAZES,
  advanceAboutGaze,
  getAboutGazePose,
  measureAboutGazes,
} from "./about-story-motion";

const bounds = { min: [-0.1, -0.2, -0.1], max: [0.1, 0.3, 0.1] };
const point = [0, 0.1, 0.05, 0, 0, 1, 0.5, 2, 0.7];

describe("photo tone handoff", () => {
  const base = { version: 1, bounds, points: [point, [0.1, ...point.slice(1)]] };
  const candidate = { ...base, points: base.points.map((row, i) => row.map((n, j) => j === 6 ? 0.1 + i * 0.25 : n)) };

  it("keeps every geometry attribute and accepts independent tone changes", () => {
    const result = decodeAboutPhotoTone(base, candidate);
    const original = decodeAboutBust(base);
    expect(result.positions).toEqual(original.positions);
    expect(result.normals).toEqual(original.normals);
    expect(result.appearance).toEqual(new Float32Array([0.1, 2, 0.7, 0.35, 2, 0.7]));
    expect(original.appearance[0]).toBe(0.5);
  });

  it.each([
    { version: 2 },
    { bounds: { ...bounds, max: [0.100000000001, 0.3, 0.1] } },
    { points: candidate.points.slice(1) },
    { points: candidate.points.slice().reverse() },
    ...[0, 3, 7, 8].map((column) => ({
      points: candidate.points.map((row, i) => row.map((n, j) => i === 0 && j === column ? n + 1e-12 : n)),
    })),
    { points: candidate.points.map((row) => row.map((n, j) => j === 6 ? 2 : n)) },
  ])("rejects changed geometry or invalid tone %o", (change) => {
    expect(() => decodeAboutPhotoTone(base, { ...candidate, ...change })).toThrow();
  });
});

describe("Blender review calibration", () => {
  it("uses the sheet camera and keeps roll at the chapter endpoint and during the turn", () => {
    expect(ABOUT_BLENDER_CAMERA).toMatchObject({ span: 0.405, y: 0.112, z: 1.8 });
    const intention = getAboutGazePose(0.5, ABOUT_BLENDER_GAZES);
    const practice = getAboutGazePose(0.85, ABOUT_BLENDER_GAZES);
    expect(intention).toEqual({ pitch: -Math.PI / 180, yaw: 17 * Math.PI / 180, roll: -2 * Math.PI / 180 });
    expect(advanceAboutGaze(intention, practice, 20).roll).toBeLessThan(intention.roll);
  });

  it("decodes an indexed surface and rejects truncated or out-of-range geometry", () => {
    const data = new ArrayBuffer(12 + 9 * 2 + 2 + 3 * 4);
    const header = new Uint32Array(data, 0, 3);
    header.set([0x31534241, 3, 3]);
    new Int16Array(data, 12, 9).set([100, 0, 0, 0, 200, 0, 0, 0, -300]);
    const indices = new Uint32Array(data, 32);
    indices.set([0, 1, 2]);
    const surface = decodeAboutBustSurface(data);
    expect(surface.positions[0]).toBeCloseTo(0.001);
    expect(surface.positions[8]).toBeCloseTo(-0.003);
    expect([...surface.indices]).toEqual([0, 1, 2]);
    expect(() => decodeAboutBustSurface(data.slice(0, -1))).toThrow();
    indices[0] = 3;
    expect(() => decodeAboutBustSurface(data)).toThrow();
  });
});

describe("About bust v1", () => {
  it("packs local meters and all attributes without requiring a fixed count", () => {
    const bust = decodeAboutBust({ version: 1, bounds, points: [point] });
    expect(bust.positions).toHaveLength(3);
    expect(bust.positions[1]).toBeCloseTo(0.1);
    expect(bust.normals).toEqual(new Float32Array([0, 0, 1]));
    expect(bust.appearance).toEqual(new Float32Array([0.5, 2, 0.7]));
  });

  it.each([
    { version: 2 },
    { bounds: { ...bounds, max: [0, -0.3, 0] } },
    { points: [] },
    { points: [[...point.slice(0, -1)]] },
    { points: [[1, ...point.slice(1)]] },
    { points: [[...point.slice(0, 5), 0.5, ...point.slice(6)]] },
    { points: [[...point.slice(0, 6), -0.5, 2, 1]] },
    { points: [[...point.slice(0, 7), 1.25, 1]] },
    { points: [[...point.slice(0, 8), 1.01]] },
  ])("rejects invalid data %o", (override) => {
    expect(() => decodeAboutBust({ version: 1, bounds, points: [point], ...override })).toThrow();
  });

  it("loads a deterministic fixture with points in all three dimensions", () => {
    const fixture = createAboutBustFixture();
    expect(fixture).toEqual(createAboutBustFixture());
    const bust = decodeAboutBust(fixture);
    expect(bust.positions.length / 3).toBeGreaterThan(1000);
    expect(bust.bounds.min.every((value, axis) => value < 0 && bust.bounds.max[axis] > 0)).toBe(true);
  });
});

describe("About gaze", () => {
  it("uses desktop heading coordinates for direction and stacked calibrations for mobile", () => {
    const gazes = measureAboutGazes({ x: 500, y: 280, width: 420, height: 420 }, [
      { x: 180, y: 80 }, { x: 800, y: 280 }, { x: 180, y: 460 },
    ]);
    expect(gazes[0].yaw).toBeLessThan(0);
    expect(gazes[0].pitch).toBeLessThan(0);
    expect(gazes[1].yaw).toBeGreaterThan(0);
    expect(gazes[1].pitch).toBe(0);
    expect(gazes[2].yaw).toBeLessThan(0);
    expect(gazes[2].pitch).toBeGreaterThan(0);
    expect(getAboutGazePose(0.85)).toEqual(ABOUT_STACKED_GAZES[2]);
    expect(getAboutGazePose(0.5, gazes)).toEqual(gazes[1]);
  });

  it("uses the visible pose when reversing mid-transition and reaches the exact endpoint", () => {
    const origin = getAboutGazePose(0.16);
    const intention = getAboutGazePose(0.5);
    const turning = advanceAboutGaze(origin, intention, 40);
    const reversing = advanceAboutGaze(turning, origin, 16);
    expect(turning.yaw).toBeGreaterThan(origin.yaw);
    expect(turning.yaw).toBeLessThan(intention.yaw);
    expect(reversing.yaw).toBeLessThan(turning.yaw);
    expect(reversing.yaw).toBeGreaterThan(origin.yaw);
    let settled = reversing;
    for (let frame = 0; frame < 100; frame++) {
      settled = advanceAboutGaze(settled, origin, 16);
    }
    expect(settled).toEqual(origin);
  });
});
