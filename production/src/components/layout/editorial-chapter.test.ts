import { describe, expect, it } from "vitest";
import { selectEditorialChapter } from "./editorial-chapter";

describe("selectEditorialChapter", () => {
  it("starts at Welcome", () => {
    expect(selectEditorialChapter([60, 900, 1700, 2400, 3100], 200, 0, false)).toBe(0);
  });
  it("selects the latest section crossing the reading line", () => {
    expect(selectEditorialChapter([-900, -100, 180, 700, 1200], 200, 0, false)).toBe(2);
  });
  it("allows direct jumps between chapters", () => {
    expect(selectEditorialChapter([-3000, -2200, -1400, -600, 160], 200, 0, false)).toBe(4);
  });
  it("holds the current chapter inside a small backward dead band", () => {
    expect(selectEditorialChapter([-600, 207, 900], 200, 1, false)).toBe(1);
    expect(selectEditorialChapter([-600, 213, 900], 200, 1, false)).toBe(0);
  });
  it("selects a short final chapter at the document bottom", () => {
    expect(selectEditorialChapter([-3000, -2200, -1400, -600, 480], 200, 3, true)).toBe(4);
  });
  it("ignores missing sections represented by infinity", () => {
    expect(selectEditorialChapter([-400, Infinity, 170, 900], 200, 0, false)).toBe(2);
  });
});
