import { describe, expect, it } from "vitest";
import { getAboutNavigationPlan, getAboutNavigationProgress, getAboutScrollPosition } from "./about-chapter-navigation";
import { ABOUT_CHAPTER_TARGETS, getAboutStoryFrame } from "./about-story-motion";
import { aboutVideoProgress, aboutVideoTime } from "./about-video-motion";
import { getPortraitScrollFrame } from "./about-portrait-motion";

describe("About chapter navigation", () => {
  it("inverts the media timeline throughout the scroll range", () => {
    for (let i = 0; i <= 1000; i++) {
      const progress = i / 1000;
      expect(aboutVideoProgress(aboutVideoTime(progress))).toBeCloseTo(progress, 10);
    }
    expect(aboutVideoProgress(NaN)).toBe(0);
    expect(aboutVideoProgress(-5)).toBe(0);
    expect(aboutVideoProgress(999)).toBe(1);
  });

  it("plays every chapter in either direction without skipping the middle", () => {
    const forward = getAboutNavigationPlan(ABOUT_CHAPTER_TARGETS[0], 2)!;
    const reverse = getAboutNavigationPlan(ABOUT_CHAPTER_TARGETS[2], 0)!;
    expect(getAboutNavigationProgress(forward, 0)).toBe(forward.start);
    expect(getAboutNavigationProgress(forward, 1)).toBe(forward.target);
    const visited = new Set<number>();
    let previous = forward.start;
    for (let i = 0; i <= 1000; i++) {
      const t = i / 1000;
      const p = getAboutNavigationProgress(forward, t);
      expect(p).toBeGreaterThanOrEqual(previous);
      expect(getAboutNavigationProgress(reverse, 1 - t)).toBeCloseTo(p, 10);
      const frame = getAboutStoryFrame(p);
      visited.add(frame.chapter);
      expect(frame.reveals.filter(amount => amount > 0).length).toBeLessThanOrEqual(1);
      previous = p;
    }
    expect([...visited]).toEqual([0, 1, 2]);
  });

  it("allocates substantial playback time to each narrow scroll turn", () => {
    const plan = getAboutNavigationPlan(0.16, 1)!;
    const mediaSpan = plan.targetTime - plan.startTime;
    expect((aboutVideoTime(0.38) - aboutVideoTime(0.30)) / mediaSpan).toBeGreaterThan(0.6);
    expect(plan.duration).toBeGreaterThan(1);
    expect(getAboutNavigationPlan(0.16, 2)!.duration).toBeGreaterThan(plan.duration);
  });

  it("retargets from the current visible progress without resetting the portrait", () => {
    const plan = getAboutNavigationPlan(0.16, 2)!;
    const current = getAboutNavigationProgress(plan, 0.43);
    const reversal = getAboutNavigationPlan(current, 0, 2)!;
    expect(getAboutNavigationProgress(reversal, 0)).toBe(current);
    expect(getPortraitScrollFrame(getAboutNavigationProgress(reversal, 0))).toEqual(getPortraitScrollFrame(current));
    expect(getAboutNavigationProgress(reversal, 1)).toBe(0.16);
  });

  it("ignores repeated targets but lets a partly revealed chapter settle", () => {
    expect(getAboutNavigationPlan(0.16, 0)).toBeNull();
    expect(getAboutNavigationPlan(0.32, 2, 2)).toBeNull();
    expect(getAboutNavigationPlan(0.32, 0)?.target).toBe(0.16);
    expect(getAboutNavigationPlan(0.16, 0, 2)?.target).toBe(0.16);
  });

  it("maps progress to the real pin range and uses the same frames in flow", () => {
    const plan = getAboutNavigationPlan(0.16, 1)!;
    const range = { start: 120, end: 1120 };
    for (let i = 0; i <= 20; i++) {
      const progress = getAboutNavigationProgress(plan, i / 20);
      const scroll = getAboutScrollPosition(range, progress);
      expect((scroll - range.start) / (range.end - range.start)).toBeCloseTo(progress, 10);
    }
    expect(getAboutScrollPosition(range, plan.target)).toBe(620);
  });
});
