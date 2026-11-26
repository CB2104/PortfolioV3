import { describe, expect, it } from "vitest";
import { getDeleteCount, getRevealDuration, getRevealFrame } from "./hero-headline-reveal";

describe("hero headline OVR timing", () => {
  it("bounds the reveal duration according to title length", () => {
    expect(getRevealDuration(9)).toBe(550);
    expect(getRevealDuration(35)).toBe(840);
    expect(getRevealDuration(100)).toBe(850);
  });

  it("reveals the complete title without overshooting", () => {
    expect(getRevealFrame(0, 10).revealed).toBe(0);
    expect(getRevealFrame(275, 10).revealed).toBe(5);
    expect(getRevealFrame(550, 10).revealed).toBe(10);
    expect(getRevealFrame(2000, 10).revealed).toBe(10);
  });

  it("blinks twice and stops", () => {
    expect(getRevealFrame(550, 10).caretVisible).toBe(true);
    expect(getRevealFrame(750, 10).caretVisible).toBe(false);
    expect(getRevealFrame(950, 10).caretVisible).toBe(true);
    expect(getRevealFrame(1150, 10).caretVisible).toBe(false);
    expect(getRevealFrame(1349, 10).done).toBe(false);
    expect(getRevealFrame(1350, 10)).toEqual({
      revealed: 10,
      caretVisible: false,
      done: true,
    });
  });
});

describe("hero headline reverse OVR", () => {
  it("deletes from the end during the first half of the morph", () => {
    expect(getDeleteCount(0, 10)).toBe(10);
    expect(getDeleteCount(0.25, 10)).toBe(5);
    expect(getDeleteCount(0.5, 10)).toBe(0);
    expect(getDeleteCount(1, 10)).toBe(0);
  });

  it("clamps progress and handles an interrupted or empty reveal", () => {
    expect(getDeleteCount(-1, 3)).toBe(3);
    expect(getDeleteCount(0.25, 3)).toBe(2);
    expect(getDeleteCount(2, 3)).toBe(0);
    expect(getDeleteCount(0, 0)).toBe(0);
  });
});
