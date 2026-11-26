import { describe, expect, it } from "vitest";
import { createParticleInteraction, particleInteractionConfig } from "./particle-interaction";

function fixture() {
  const rest = new Float32Array([0.05, 0, 0, 0.55, 0, 0, 1, 1, 0]);
  return { rest, positions: rest.slice(), sizes: new Float32Array([1, 1, 1]), model: createParticleInteraction(3) };
}

describe("shared particle interaction", () => {
  it("distorts two distant groups in the same frame", () => {
    const { rest, positions, sizes, model } = fixture();
    expect(model.moveMany(rest, sizes, [{ x: 0, y: 0 }, { x: 0.5, y: 0 }], 1, 0)).toBe(true);
    model.advance(100, positions, rest, 1);
    expect(positions[0]).toBeGreaterThan(rest[0]);
    expect(positions[3]).toBeGreaterThan(rest[3]);
    expect(positions.slice(6)).toEqual(rest.slice(6));
  });

  it("sums overlapping impulses independently of contact ordering and caps displacement", () => {
    const a = fixture();
    const b = fixture();
    const contacts = [{ x: 0.03, y: 0 }, { x: 0.04, y: 0 }];
    a.model.moveMany(a.rest, a.sizes, contacts, 1, 0);
    b.model.moveMany(b.rest, b.sizes, [...contacts].reverse(), 1, 0);
    a.model.advance(100, a.positions, a.rest, 1);
    b.model.advance(100, b.positions, b.rest, 1);
    expect(a.positions).toEqual(b.positions);
    expect(a.positions[0] - a.rest[0]).toBeCloseTo(particleInteractionConfig.maxDisplacement, 6);
  });

  it("keeps the first trail when only the second finger moves, then reaches exact rest", () => {
    const { rest, positions, sizes, model } = fixture();
    model.moveMany(rest, sizes, [{ x: 0, y: 0 }, { x: 0.5, y: 0 }], 1, 0);
    model.advance(100, positions, rest, 1);
    const first = positions[0];
    model.moveMany(rest, sizes, [{ x: 0.5, y: 0 }], 1, 100);
    model.advance(200, positions, rest, 1);
    expect(positions[0]).toBeCloseTo(first, 6);
    expect(model.advance(2100, positions, rest, 1)).toBe(false);
    expect(positions).toEqual(rest);
  });

  it("uses the correct center direction for each renderer coordinate system", () => {
    const rest = new Float32Array([0, 0, 0]);
    const sizes = new Float32Array([1]);
    const hero = createParticleInteraction(1, -1);
    const about = createParticleInteraction(1, 1);
    const a = rest.slice();
    const b = rest.slice();
    for (const model of [hero, about]) model.moveMany(rest, sizes, [{ x: 0, y: 0 }], 1, 0);
    hero.advance(100, a, rest, 1);
    about.advance(100, b, rest, 1);
    expect(a[0]).toBe(b[0]);
    expect(a[1]).toBe(-b[1]);
  });

  it("ignores an empty batch and invisible points", () => {
    const { rest, sizes, model } = fixture();
    sizes.fill(0);
    expect(model.moveMany(rest, sizes, [], 1, 0)).toBe(false);
    expect(model.moveMany(rest, sizes, [{ x: 0, y: 0 }], 1, 0)).toBe(false);
  });
});
