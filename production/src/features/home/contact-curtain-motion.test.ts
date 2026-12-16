import { describe, expect, it } from "vitest";
import { getContactCurtainFrame, getContactCurtainGeometry } from "./contact-curtain-motion";

describe("Contact curtain", () => {
  it("has exact endpoints and clamps invalid progress", () => {
    expect(getContactCurtainFrame(0)).toEqual({ curtainInset: 0, headlineInset: 100 });
    expect(getContactCurtainFrame(1)).toEqual({ curtainInset: 100, headlineInset: 0 });
    expect(getContactCurtainFrame(-1)).toEqual(getContactCurtainFrame(0));
    expect(getContactCurtainFrame(Infinity)).toEqual(getContactCurtainFrame(1));
  });
  it("opens monotonically and reverses deterministically", () => {
    let previous = getContactCurtainFrame(0);
    for (let i = 1; i <= 1000; i++) {
      const frame = getContactCurtainFrame(i / 1000);
      expect(frame.curtainInset).toBeGreaterThanOrEqual(previous.curtainInset);
      expect(frame.headlineInset).toBeLessThanOrEqual(previous.headlineInset);
      expect(frame).toEqual(getContactCurtainFrame(i / 1000));
      previous = frame;
    }
  });
  it("delays the headline until the boundary begins opening", () => {
    expect(getContactCurtainFrame(0.2).headlineInset).toBe(100);
    expect(getContactCurtainFrame(0.5).headlineInset).toBeLessThan(100);
    expect(getContactCurtainFrame(0.96).headlineInset).toBeCloseTo(0);
  });
  it("never extends the curtain beyond the safe band", () => {
    for (const [viewport, header, safeBand, compact] of [[768, 58, 110, false], [844, 60, 450, true], [390, 56, 70, true]] as const) {
      const geometry = getContactCurtainGeometry(viewport, header, safeBand, compact);
      expect(geometry.height).toBeLessThanOrEqual(safeBand);
      expect(geometry.height).toBeGreaterThan(0);
      expect(geometry.distance).toBeGreaterThan(0);
      expect(geometry.distance).toBeLessThan(viewport - header);
    }
  });
  it("falls back for insufficient space and invalid dimensions", () => {
    expect(getContactCurtainGeometry(150, 60, 50, true).height).toBe(0);
    expect(getContactCurtainGeometry(768, 60, 12, false).height).toBe(0);
    expect(getContactCurtainGeometry(NaN, 60, 80, false).height).toBe(0);
  });
});
