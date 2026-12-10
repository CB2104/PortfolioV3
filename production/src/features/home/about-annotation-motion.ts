import { ABOUT_CHAPTER_TARGETS, getAboutStoryFrame, type AboutChapterIndex } from "./about-story-motion";

type Point = Readonly<{ x: number; y: number }>;
type Rect = Readonly<{ left: number; top: number; width: number; height: number }>;

const clamp = (value: number) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
const ramp = (amount: number, start: number, end: number) => clamp((amount - start) / (end - start));

/** Pure, reversible sub-phases of the existing story reveal. No extra clock. */
export function getAboutAnnotationFrame(reveal: number) {
  const amount = clamp(reveal);
  return {
    rule: ramp(amount, 0, 0.38),
    line: ramp(amount, 0.15, 0.7),
    anchor: ramp(amount, 0.55, 0.9),
    text: ramp(amount, 0.24, 1),
  };
}

/** The current poster/video is square and uses object-fit: contain.
 * These are editorial screen-space regions, not tracked 3D landmarks.
 */
export function getAboutAnnotationGeometry(
  index: AboutChapterIndex,
  stage: Rect,
  portrait: Rect,
  rule: Rect,
  anatomical: boolean,
): { start: Point; elbow: Point; anchor: Point } | null {
  if (![stage, portrait, rule].every((rect) =>
    [rect.left, rect.top, rect.width, rect.height].every(Number.isFinite)) ||
    stage.width <= 0 || stage.height <= 0 || portrait.width <= 0 || portrait.height <= 0 ||
    rule.width <= 0) return null;

  const size = Math.min(portrait.width, portrait.height);
  const left = portrait.left - stage.left + (portrait.width - size) / 2;
  const top = portrait.top - stage.top + (portrait.height - size) / 2;
  const { focusX, focusY } = getAboutStoryFrame(ABOUT_CHAPTER_TARGETS[index]);
  const anchor = { x: left + focusX * size, y: top + focusY * size };
  const right = index === 1;
  const direction = right ? -1 : 1;
  const start = anatomical
    ? { x: rule.left - stage.left + (right ? 0 : rule.width), y: rule.top - stage.top + rule.height / 2 }
    : { x: left + (right ? 0.88 : 0.12) * size, y: anchor.y - size * 0.065 };
  // Keep the elbow between the start and target; never overshoot the anchor.
  const distance = Math.max(0, (anchor.x - start.x) * direction);
  const elbow = { x: start.x + direction * Math.min(size * 0.10, distance * 0.45), y: start.y };
  return { start, elbow, anchor };
}
