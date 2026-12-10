import { describe, expect, it } from "vitest";
import { ABOUT_CHAPTER_TARGETS, createAboutHaptics, getAboutChapterDestination, getAboutStoryFrame } from "./about-story-motion";

describe("About narrative progress", () => {
  it("starts with the first chapter fully readable", () => {
    expect(getAboutStoryFrame(0).reveals).toEqual([1, 0, 0]);
  });

  it("selects a chapter in flow and maps the same progress into a pin range", () => {
    expect(getAboutChapterDestination(2, 0)).toEqual({ progress: 0.85, scrollTop: null });
    expect(getAboutChapterDestination(1, 0, { start: 100, end: 900 })).toEqual({ progress: 0.5, scrollTop: 500 });
    expect(getAboutChapterDestination(1, 1)).toBeNull();
  });

  it("opens the correct chapter at every navigation target", () => {
    ABOUT_CHAPTER_TARGETS.forEach((progress, index) => {
      const frame = getAboutStoryFrame(progress);
      expect(frame.chapter).toBe(index);
      expect(frame.reveals).toEqual([0, 1, 2].map(i => Number(i === index)));
    });
  });
  it("closes one chapter before revealing the next", () => {
    for (let i = 0; i <= 1000; i++) {
      const frame = getAboutStoryFrame(i / 1000);
      expect(frame.reveals.filter(reveal => reveal > 0).length).toBeLessThanOrEqual(1);
      expect(frame.reveals.every(reveal => reveal >= 0 && reveal <= 1)).toBe(true);
    }
  });
  it("is deterministic, reversible and clamps invalid progress", () => {
    const first = getAboutStoryFrame(0.5);
    getAboutStoryFrame(0.9);
    expect(getAboutStoryFrame(0.5)).toEqual(first);
    expect(getAboutStoryFrame(-1)).toEqual(getAboutStoryFrame(0));
    expect(getAboutStoryFrame(2)).toEqual(getAboutStoryFrame(1));
    expect(getAboutStoryFrame(NaN)).toEqual(getAboutStoryFrame(0));
  });
});

describe("optional About haptics", () => {
  it("suppresses duplicates, inactive input, and scroll without explicit intent", () => {
    const pulses: number[] = [];
    const haptics = createAboutHaptics({ vibrate: (ms) => { pulses.push(ms); return true; } });
    haptics.pulse("selection", 0, true, false);
    haptics.pulse("selection", 100, false, true);
    haptics.pulse("selection", 200, true, true);
    haptics.pulse("scroll", 260, true, true);
    haptics.pulse("scroll", 530, true, true);
    expect(pulses).toEqual([16]);
    haptics.noteScrollIntent(600);
    haptics.pulse("scroll", 620, true, true);
    haptics.clearScrollIntent();
    haptics.pulse("scroll", 1000, true, true);
    expect(pulses).toEqual([16, 12]);
  });

  it("keeps navigation safe without vibration support or when the API rejects", () => {
    expect(createAboutHaptics({}).pulse("selection", 1, true, true)).toBe(false);
    expect(createAboutHaptics({ vibrate: () => { throw Error("unavailable"); } })
      .pulse("selection", 1, true, true)).toBe(false);
  });
});
