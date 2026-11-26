import { describe, expect, it } from "vitest";
import { createHeroParticleHover, getHoverSceneScale, heroHoverConfig } from "./hero-particle-hover";

function fixture() {
  const rest = new Float32Array([0.05, 0, 0, 0.35, 0, 0, 0.75, 0, 0, 0.06, 0, 0]);
  const positions = rest.slice();
  const diameters = new Float32Array([1, 1, 1, 0]);
  return { rest, positions, diameters, hover: createHeroParticleHover(4) };
}

describe("About-style Hero hover", () => {
  it("repels nearby particles and ignores distant and invisible points", () => {
    const { hover, rest, positions, diameters } = fixture();
    expect(hover.move(rest, diameters, 0, 0, 1, 0)).toBe(true);
    expect(hover.advance(100, positions, rest, 1)).toBe(true);
    expect(positions[0] - rest[0]).toBeCloseTo((1 - 0.05 / 0.14) ** 2 * 0.055, 6);
    expect(Array.from(positions.slice(3))).toEqual(Array.from(rest.slice(3)));
  });

  it("preserves the trail when the pointer moves to another local group", () => {
    const { hover, rest, positions, diameters } = fixture();
    hover.move(rest, diameters, 0, 0, 1, 0);
    hover.advance(100, positions, rest, 1);
    const first = positions[0];
    hover.move(rest, diameters, 0.30, 0, 1, 100);
    hover.advance(200, positions, rest, 1);
    expect(positions[0]).toBeCloseTo(first, 6);
    expect(positions[3]).toBeGreaterThan(rest[3]);
  });

  it("caps accumulated displacement", () => {
    const { hover, rest, positions, diameters } = fixture();
    for (let i = 0; i < 20; i++) {
      hover.move(rest, diameters, 0, 0, 1, i * 100);
      hover.advance(i * 100 + 100, positions, rest, 1);
    }
    expect(positions[0] - rest[0]).toBeCloseTo(heroHoverConfig.maxDisplacement, 6);
  });

  it("holds, recovers progressively and reaches exact rest", () => {
    const { hover, rest, positions, diameters } = fixture();
    hover.move(rest, diameters, 0, 0, 1, 0);
    hover.advance(100, positions, rest, 1);
    const peak = positions[0];
    hover.advance(650, positions, rest, 1);
    expect(positions[0]).toBeCloseTo(peak, 6);
    hover.advance(1300, positions, rest, 1);
    expect(positions[0]).toBeLessThan(peak);
    expect(positions[0]).toBeGreaterThan(rest[0]);
    expect(hover.advance(2000, positions, rest, 1)).toBe(false);
    expect(positions).toEqual(rest);
  });

  it("does not extend recovery for pointer movement outside particles", () => {
    const { hover, rest, positions, diameters } = fixture();
    hover.move(rest, diameters, 0, 0, 1, 0);
    expect(hover.move(rest, diameters, 4, 4, 1, 1000)).toBe(false);
    expect(hover.advance(2000, positions, rest, 1)).toBe(false);
  });

  it("clears previous-scene offsets when reset", () => {
    const { hover, rest, positions, diameters } = fixture();
    hover.move(rest, diameters, 0, 0, 1, 0);
    hover.advance(100, positions, rest, 1);
    hover.reset();
    const nextRest = new Float32Array([2, 2, 0, 3, 3, 0, 4, 4, 0, 5, 5, 0]);
    positions.set(nextRest);
    hover.move(nextRest, diameters, 2, 2, 1, 200);
    hover.advance(300, positions, nextRest, 1);
    expect(positions[0]).toBeGreaterThan(2);
    expect(positions[1]).toBeLessThan(2);
    expect(Array.from(positions.slice(3))).toEqual(Array.from(nextRest.slice(3)));
  });

  it("scales radius and displacement consistently across zoom/aspect", () => {
    for (const scale of [0.5, 1, 3]) {
      const { hover, rest, positions, diameters } = fixture();
      for (let i = 0; i < rest.length; i++) rest[i] *= scale;
      positions.set(rest);
      hover.move(rest, diameters, 0, 0, scale, 0);
      hover.advance(100, positions, rest, scale);
      expect((positions[0] - rest[0]) / scale).toBeCloseTo((1 - 0.05 / 0.14) ** 2 * 0.055, 6);
    }
    expect(getHoverSceneScale(2.42, 1.5, 2)).toBeCloseTo(1.9965, 6);
  });

  it("seeds the existing pose when switching from touch to hover", () => {
    const { hover, rest, positions, diameters } = fixture();
    positions[3] += 0.02;
    hover.seed(positions, rest, 1);
    hover.move(rest, diameters, 0, 0, 1, 0);
    hover.advance(100, positions, rest, 1);
    expect(positions[3] - rest[3]).toBeCloseTo(0.02, 6);
  });
});
