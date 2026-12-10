import { describe, expect, it } from "vitest";
import { getAboutEntranceFrame, shouldAnimateAboutEntrance } from "./about-entrance-motion";

const eligible = { reducedMotion: false, documentHidden: false, directDestination: false, top: 900, viewportHeight: 768 };

describe("About editorial aperture", () => {
  it("arms only for an unseen section below the fold", () => {
    expect(shouldAnimateAboutEntrance(eligible)).toBe(true);
    expect(shouldAnimateAboutEntrance({ ...eligible, top: 767 })).toBe(false);
    expect(shouldAnimateAboutEntrance({ ...eligible, top: -10 })).toBe(false);
  });
  it("fails open for reduced motion, deep links and hidden documents", () => {
    expect(shouldAnimateAboutEntrance({ ...eligible, reducedMotion: true })).toBe(false);
    expect(shouldAnimateAboutEntrance({ ...eligible, directDestination: true })).toBe(false);
    expect(shouldAnimateAboutEntrance({ ...eligible, documentHidden: true })).toBe(false);
  });
  it("fails open for invalid geometry", () => {
    expect(shouldAnimateAboutEntrance({ ...eligible, top: NaN })).toBe(false);
    expect(shouldAnimateAboutEntrance({ ...eligible, viewportHeight: 0 })).toBe(false);
  });
  it("starts fully masked and ends fully visible", () => {
    expect(getAboutEntranceFrame(0)).toEqual({ apertureX: 0, apertureY: 0, mastheadMask: 100, headlineMask: 100, portraitMask: 50 });
    expect(getAboutEntranceFrame(1)).toEqual({ apertureX: 100, apertureY: 100, mastheadMask: 0, headlineMask: 0, portraitMask: 0 });
  });
  it("clamps out of range inputs and fails open for non-finite progress", () => {
    expect(getAboutEntranceFrame(-1)).toEqual(getAboutEntranceFrame(0));
    expect(getAboutEntranceFrame(2)).toEqual(getAboutEntranceFrame(1));
    expect(getAboutEntranceFrame(NaN)).toEqual(getAboutEntranceFrame(1));
  });
  it("opens both sheets monotonically, with staggered content reveals", () => {
    let previous = getAboutEntranceFrame(0);
    for (let i = 1; i <= 1000; i++) {
      const frame = getAboutEntranceFrame(i / 1000);
      expect(frame.apertureX).toBeGreaterThanOrEqual(previous.apertureX);
      expect(frame.apertureY).toBeGreaterThanOrEqual(previous.apertureY);
      expect(frame.mastheadMask).toBeLessThanOrEqual(previous.mastheadMask);
      expect(frame.headlineMask).toBeLessThanOrEqual(previous.headlineMask);
      expect(frame.portraitMask).toBeLessThanOrEqual(previous.portraitMask);
      previous = frame;
    }
    expect(getAboutEntranceFrame(0.15).mastheadMask).toBeLessThan(100);
    expect(getAboutEntranceFrame(0.15).headlineMask).toBe(100);
    expect(getAboutEntranceFrame(0.20).portraitMask).toBe(50);
  });
});
