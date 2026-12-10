import { describe, expect, it } from "vitest";
import { advanceMobileProgress, MOBILE_CLOSE_MS, MOBILE_OPEN_MS, mobileFooterProgress, mobileGlyphCount, mobilePanelProgress, mobileRowProgress } from "./mobile-navigation-motion";

describe("mobile navigation reversible motion", () => {
  it("opens in 600 ms and closes in 450 ms", () => {
    expect(advanceMobileProgress(0, 1, MOBILE_OPEN_MS)).toBe(1);
    expect(advanceMobileProgress(1, 0, MOBILE_CLOSE_MS)).toBe(0);
    expect(MOBILE_CLOSE_MS).toBeLessThan(MOBILE_OPEN_MS);
  });
  it("reverses from the current progress without jumping to an endpoint", () => {
    const half = advanceMobileProgress(0, 1, 300);
    expect(half).toBe(0.5);
    const reversing = advanceMobileProgress(half, 0, 90);
    expect(reversing).toBeCloseTo(0.3);
    expect(advanceMobileProgress(reversing, 1, 120)).toBeCloseTo(0.5);
  });
  it("clamps overshoot and ignores negative elapsed", () => {
    expect(advanceMobileProgress(0.5, 1, 900)).toBe(1);
    expect(advanceMobileProgress(0.5, 0, 900)).toBe(0);
    expect(advanceMobileProgress(0.5, 1, -1)).toBe(0.5);
  });
  it("reveals rows in order and finishes even for a longer directory", () => {
    for (const count of [1, 7, 8, 12]) {
      expect(mobileRowProgress(0, 0, count)).toBe(0);
      expect(mobileRowProgress(1, count - 1, count)).toBe(1);
      expect(mobileRowProgress(0.5, 0, count)).toBeGreaterThanOrEqual(mobileRowProgress(0.5, count - 1, count));
    }
  });
  it("retracts the last row first and deletes only the visible prefix", () => {
    expect(mobileRowProgress(0.8, 0, 7)).toBe(1);
    expect(mobileRowProgress(0.8, 6, 7)).toBeLessThan(1);
    expect(mobileGlyphCount(0.5, 11)).toBe(5);
    expect(mobileGlyphCount(0, 11)).toBe(0);
    expect(mobileGlyphCount(1, 11)).toBe(11);
  });
  it("finishes the panel before the controls and preserves exact endpoints", () => {
    expect(mobilePanelProgress(0)).toBe(0);
    expect(mobilePanelProgress(0.5)).toBe(1);
    expect(mobileFooterProgress(0.5)).toBe(0);
    expect(mobileFooterProgress(1)).toBe(1);
  });
});
