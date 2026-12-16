import { ABOUT_CHAPTER_TARGETS, getAboutStoryFrame, type AboutChapterIndex } from "./about-story-motion";
import { aboutVideoTime, aboutVideoProgress } from "./about-video-motion";

export function getAboutNavigationPlan(
  from: number,
  chapter: AboutChapterIndex,
  pending: AboutChapterIndex | null = null,
) {
  const start = Number.isFinite(from) ? Math.min(1, Math.max(0, from)) : 0;
  const target = ABOUT_CHAPTER_TARGETS[chapter];
  if (pending === chapter) return null;
  const frame = getAboutStoryFrame(start);
  // A click on the fully open chapter is a no-op, but a partially open
  // chapter (or a reversal of an in-flight navigation) must be able to settle.
  if (pending === null && frame.chapter === chapter && frame.reveals[chapter] === 1) return null;
  const startTime = aboutVideoTime(start);
  const targetTime = aboutVideoTime(target);
  return {
    start,
    target,
    startTime,
    targetTime,
    // Pace by actual media time, not uniform scroll distance: the two turns
    // occupy narrow scroll intervals but most of the video frames.
    duration: Math.min(2.6, Math.max(0.35, Math.abs(targetTime - startTime) / 2.6)),
  };
}

export type AboutNavigationPlan = NonNullable<ReturnType<typeof getAboutNavigationPlan>>;

export function getAboutNavigationProgress(plan: AboutNavigationPlan, fraction: number) {
  const t = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
  if (t === 0) return plan.start;
  if (t === 1) return plan.target;
  return aboutVideoProgress(plan.startTime + (plan.targetTime - plan.startTime) * t);
}

export function getAboutScrollPosition(range: { start: number; end: number }, progress: number) {
  return range.start + (range.end - range.start) * progress;
}
