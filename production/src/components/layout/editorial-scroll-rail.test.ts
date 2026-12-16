import { describe, expect, it } from "vitest";
import { editorialScrollRange, railKeyboardTarget, scrollFraction, scrollRange, scrollTarget } from "./editorial-scroll-rail";

describe("editorial scroll rail", () => {
  it("uses the scrollable distance, not total document height", () => {
    expect(scrollRange(5000, 1000)).toBe(4000);
    expect(scrollFraction(2000, 4000)).toBe(0.5);
    expect(scrollTarget(500, 4000)).toBe(2000);
  });
  it("clamps overscroll and empty documents", () => {
    expect(scrollRange(500, 1000)).toBe(0);
    expect(scrollFraction(-25, 4000)).toBe(0);
    expect(scrollFraction(4500, 4000)).toBe(1);
    expect(scrollFraction(0, 0)).toBe(0);
    expect(scrollTarget(1200, 4000)).toBe(4000);
    expect(scrollTarget(-20, 4000)).toBe(0);
    expect(scrollTarget(500, 0)).toBe(0);
  });
  it("ends at the first visible pixel of the footer, not the document bottom", () => {
    expect(editorialScrollRange(5500, 900, 4300)).toBe(3400);
    expect(scrollTarget(1000, editorialScrollRange(5500, 900, 4300))).toBe(3400);
    expect(editorialScrollRange(7500, 900, 4300)).toBe(3400);
  });
  it("recalculates after content collapse and clamps unreachable boundaries", () => {
    expect(editorialScrollRange(3500, 900, 2300)).toBe(1400);
    expect(editorialScrollRange(300, 900, 1500)).toBe(300);
    expect(editorialScrollRange(300, 900, 600)).toBe(0);
    expect(editorialScrollRange(5500, 900, 4300.75)).toBe(3400);
    expect(editorialScrollRange(3500, 900)).toBe(3500);
  });
  it("supports keyboard equivalents without dragging", () => {
    expect(railKeyboardTarget("ArrowDown", 100, 4000, 1000)).toBe(140);
    expect(railKeyboardTarget("ArrowUp", 10, 4000, 1000)).toBe(0);
    expect(railKeyboardTarget("PageDown", 100, 4000, 1000)).toBe(1000);
    expect(railKeyboardTarget("PageUp", 1000, 4000, 1000)).toBe(100);
    expect(railKeyboardTarget("Home", 100, 4000, 1000)).toBe(0);
    expect(railKeyboardTarget("End", 100, 4000, 1000)).toBe(4000);
    expect(railKeyboardTarget("Tab", 100, 4000, 1000)).toBeNull();
  });
});
