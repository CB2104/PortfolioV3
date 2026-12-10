import { describe, expect, it } from "vitest";
import { createTransitionField, TRANSITION_CONFIG, type TransitionVariant } from "./transition-visual";

const variants = Object.keys(TRANSITION_CONFIG) as TransitionVariant[];
const opacity = (paint: string | null) => paint === null ? 0 : Number(paint.slice(paint.lastIndexOf(",") + 1, -1));

describe("page transition chromatic field", () => {
  for (const variant of variants) {
    it(`${variant}: fully covers and fully clears the viewport`, () => {
      const field = createTransitionField(variant, 11, 19);
      for (let r = 0; r < 11; r++) for (let c = 0; c < 19; c++) {
        expect(field.sample("cover", 0, r, c)).toBeNull();
        expect(field.sample("cover", 1, r, c)).toBe("rgba(0,0,0,1.000)");
        expect(field.sample("reveal", 0, r, c)).toBe("rgba(0,0,0,1.000)");
        expect(field.sample("reveal", 1, r, c)).toBeNull();
      }
    });
    it(`${variant}: deterministic, varied and neutral mid-phase colors`, () => {
      const first = createTransitionField(variant, 11, 19);
      const second = createTransitionField(variant, 11, 19);
      const colors = new Set<string>();
      for (let r = 0; r < 11; r++) for (let c = 0; c < 19; c++) {
        const color = first.sample("cover", 0.5, r, c);
        expect(color).toBe(second.sample("cover", 0.5, r, c));
        if (color) {
          const [red, green, blue] = color.slice(5, -1).split(",").map(Number);
          expect(red).toBe(green);
          expect(green).toBe(blue);
          colors.add(color);
        }
      }
      expect(colors.size).toBeGreaterThan(5);
    });
    it(`${variant}: coverage never recedes before route commit; reveal never re-covers`, () => {
      const field = createTransitionField(variant, 5, 9);
      for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
        let cover = 0;
        let reveal = 1;
        for (let step = 0; step <= 100; step++) {
          const nextCover = opacity(field.sample("cover", step / 100, r, c));
          const nextReveal = opacity(field.sample("reveal", step / 100, r, c));
          expect(nextCover).toBeGreaterThanOrEqual(cover);
          expect(nextReveal).toBeLessThanOrEqual(reveal);
          cover = nextCover;
          reveal = nextReveal;
        }
      }
    });
  }
  it("keeps three distinct spatial signatures", () => {
    const snapshots = variants.map(variant => {
      const field = createTransitionField(variant, 12, 24);
      return Array.from({ length: 288 }, (_, i) => field.sample("cover", 0.42, Math.floor(i / 24), i % 24)).join("|");
    });
    expect(new Set(snapshots).size).toBe(3);
  });
});
