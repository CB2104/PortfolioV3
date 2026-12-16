import { describe, expect, it } from "vitest";
import { getAboutAnnotationFrame, getAboutAnnotationGeometry } from "./about-annotation-motion";
import { ABOUT_CHAPTER_TARGETS, getAboutStoryFrame, type AboutChapterIndex } from "./about-story-motion";
import { getAboutNavigationPlan, getAboutNavigationProgress } from "./about-chapter-navigation";

const stage = { left: 100, top: 200, width: 1000, height: 500 };
const portrait = { left: 380, top: 200, width: 440, height: 500 };
const leftRule = { left: 100, top: 270, width: 280, height: 1 };
const rightRule = { left: 820, top: 420, width: 280, height: 1 };

describe("About annotation motion", () => {
  it("has exact closed and open endpoints and clamps invalid input", () => {
    const closed = { rule: 0, line: 0, anchor: 0, text: 0 };
    expect(getAboutAnnotationFrame(0)).toEqual(closed);
    expect(getAboutAnnotationFrame(NaN)).toEqual(closed);
    expect(getAboutAnnotationFrame(-1)).toEqual(closed);
    expect(getAboutAnnotationFrame(1)).toEqual({ rule: 1, line: 1, anchor: 1, text: 1 });
  });
  it("draws the rule before the anchor and delays the copy slightly", () => {
    expect(getAboutAnnotationFrame(0.1).rule).toBeGreaterThan(0);
    expect(getAboutAnnotationFrame(0.1).line).toBe(0);
    expect(getAboutAnnotationFrame(0.2).text).toBe(0);
    expect(getAboutAnnotationFrame(0.4).line).toBeGreaterThan(0);
    expect(getAboutAnnotationFrame(0.4).anchor).toBe(0);
    expect(getAboutAnnotationFrame(0.8).anchor).toBeGreaterThan(0);
  });
  it("uses the existing chapter timeline and reverses without a second clock", () => {
    const forward = getAboutNavigationPlan(ABOUT_CHAPTER_TARGETS[0], 2)!;
    const reverse = getAboutNavigationPlan(ABOUT_CHAPTER_TARGETS[2], 0)!;
    for (let i = 0; i <= 1000; i++) {
      const t = i / 1000;
      const a = getAboutStoryFrame(getAboutNavigationProgress(forward, t)).reveals.map(getAboutAnnotationFrame);
      const b = getAboutStoryFrame(getAboutNavigationProgress(reverse, 1 - t)).reveals.map(getAboutAnnotationFrame);
      expect(a.filter((f) => f.line > 0).length).toBeLessThanOrEqual(1);
      a.forEach((f, index) => {
        expect(f.line).toBeCloseTo(b[index]!.line, 8);
        expect(f.anchor).toBeCloseTo(b[index]!.anchor, 8);
        expect(f.text).toBeCloseTo(b[index]!.text, 8);
      });
    }
  });
  it("connects the inner ends of the desktop rules to the contained image", () => {
    const left = getAboutAnnotationGeometry(0, stage, portrait, leftRule, true)!;
    const right = getAboutAnnotationGeometry(1, stage, portrait, rightRule, true)!;
    expect(left.start).toEqual({ x: 280, y: 70.5 });
    expect(right.start).toEqual({ x: 720, y: 220.5 });
    expect(left.anchor.x).toBeCloseTo(280 + 0.34 * 440);
    expect(left.anchor.y).toBeCloseTo(30 + 0.30 * 440);
    expect(right.elbow.x).toBeLessThan(right.start.x);
    expect(right.elbow.x).toBeGreaterThanOrEqual(right.anchor.x);
  });
  it("keeps portrait-mode leaders and anchors inside the contained square", () => {
    const mobile = { left: 0, top: 50, width: 320, height: 600 };
    const image = { left: 10, top: 70, width: 300, height: 220 };
    for (const index of [0, 1, 2] as AboutChapterIndex[]) {
      const g = getAboutAnnotationGeometry(index, mobile, image, leftRule, false)!;
      for (const point of [g.start, g.elbow, g.anchor]) {
        expect(point.x).toBeGreaterThanOrEqual(50);
        expect(point.x).toBeLessThanOrEqual(270);
        expect(point.y).toBeGreaterThanOrEqual(20);
        expect(point.y).toBeLessThanOrEqual(240);
      }
    }
  });
  it("rejects unmeasurable geometry", () => {
    expect(getAboutAnnotationGeometry(0, stage, { ...portrait, height: 0 }, leftRule, true)).toBeNull();
    expect(getAboutAnnotationGeometry(0, stage, portrait, { ...leftRule, left: NaN }, true)).toBeNull();
  });
});
