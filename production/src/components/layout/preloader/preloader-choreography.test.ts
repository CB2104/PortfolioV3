import { describe, expect, it } from "vitest";
import { ENTRANCE_TIMING, getCellChoreography } from "./preloader-choreography";

describe("preloader choreography", () => {
  it("is deterministic and completes all color tweens before reveal", () => {
    for (let r = 0; r < 60; r += 1) {
      for (let c = 0; c < 60; c += 1) {
        const cell = getCellChoreography(r, c);
        expect(cell).toEqual(getCellChoreography(r, c));
        expect(cell.start + cell.duration).toBeLessThan(ENTRANCE_TIMING.reveal);
        expect(ENTRANCE_TIMING.reveal + cell.exitDelay + cell.exitDuration).toBeLessThan(ENTRANCE_TIMING.end - 0.05 + 0.00001);
      }
    }
  });
  it("spreads activation over the field and preserves a varied final palette", () => {
    const cells = Array.from({ length: 400 }, (_, i) => getCellChoreography(Math.floor(i / 20), i % 20));
    expect(cells.some(cell => cell.start < 0.4)).toBe(true);
    expect(cells.some(cell => cell.start > 1.1)).toBe(true);
    expect(new Set(cells.map(cell => cell.target)).size).toBeGreaterThan(3);
  });
});
