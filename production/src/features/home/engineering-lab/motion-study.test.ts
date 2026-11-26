import { describe, expect, it } from "vitest";
import { durationMs, getMotionPhase, pointCount, returnStartMs, sampleMotionStudy } from "./motion-study";

describe("Motion Study", () => {
  it("has deterministic geometry and exact rest at both ends", () => {
    const rest = sampleMotionStudy(0, 100);
    expect(rest.length).toBe(pointCount * 3);
    expect(sampleMotionStudy(durationMs, 100)).toEqual(rest);
    expect(sampleMotionStudy(0, 100)).toEqual(rest);
  });
  it("locally displaces points and leaves unaffected points at rest", () => {
    const rest = sampleMotionStudy(0, 100);
    const peak = sampleMotionStudy(500, 100);
    expect(peak).not.toEqual(rest);
    expect(peak.slice(0, 3)).toEqual(rest.slice(0, 3));
    for (let i = 0; i < rest.length; i += 3) {
      expect(Math.hypot(peak[i] - rest[i], peak[i + 1] - rest[i + 1])).toBeLessThanOrEqual(0.065001);
    }
  });
  it("scales display offsets, not underlying physics", () => {
    const rest = sampleMotionStudy(0, 100);
    const full = sampleMotionStudy(500, 100);
    const half = sampleMotionStudy(500, 50);
    expect(sampleMotionStudy(500, 0)).toEqual(rest);
    for (let i = 0; i < full.length; i += 1) expect(half[i]).toBeCloseTo((rest[i] + full[i]) / 2, 6);
  });
  it("interpolates between deterministic samples", () => {
    const a = sampleMotionStudy(500, 100);
    const b = sampleMotionStudy(520, 100);
    const mid = sampleMotionStudy(510, 100);
    for (let i = 0; i < a.length; i += 1) expect(mid[i]).toBeCloseTo((a[i] + b[i]) / 2, 6);
  });
  it("bounds inputs and identifies recovery", () => {
    expect(sampleMotionStudy(-1, 100)).toEqual(sampleMotionStudy(0, 100));
    expect(sampleMotionStudy(durationMs + 1, 100)).toEqual(sampleMotionStudy(0, 100));
    expect(sampleMotionStudy(500, 200)).toEqual(sampleMotionStudy(500, 100));
    expect(getMotionPhase(0)).toBe("rest");
    expect(getMotionPhase(100)).toBe("dispersion");
    expect(getMotionPhase(returnStartMs)).toBe("recovery");
    expect(getMotionPhase(durationMs)).toBe("rest");
  });
});
