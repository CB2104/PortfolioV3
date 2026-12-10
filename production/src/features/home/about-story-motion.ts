/** Normalized timeline; both DOM and portrait consume the same scroll progress. */
export const ABOUT_CHAPTER_TARGETS = [0.16, 0.50, 0.85] as const;
export type AboutChapterIndex = 0 | 1 | 2;
export type AboutGaze = Readonly<{ yaw: number; pitch: number; roll: number }>;
export type AboutGazes = readonly [AboutGaze, AboutGaze, AboutGaze];
type ScreenPoint = Readonly<{ x: number; y: number }>;

export const ABOUT_GAZE_LIMITS = { yaw: 0.53, pitch: 0.24 } as const;
export const ABOUT_STACKED_GAZES: AboutGazes = [
  { yaw: -0.30, pitch: -0.16, roll: 0 },
  { yaw: 0.40, pitch: 0.01, roll: 0 },
  { yaw: -0.29, pitch: 0.19, roll: 0 },
];

export type AboutStoryFrame = Readonly<{
  chapter: AboutChapterIndex;
  reveals: readonly [number, number, number];
  focusX: number;
  focusY: number;
  yaw: number;
  pitch: number;
}>;

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const ramp = (p: number, start: number, end: number) => smooth((p - start) / (end - start));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const normalizeProgress = (progress: number) => Number.isFinite(progress) ? clamp(progress) : 0;
const FIRST_TURN = [0.30, 0.38] as const;
const SECOND_TURN = [0.62, 0.70] as const;

export function measureAboutGazes(
  portrait: ScreenPoint & { width: number; height: number },
  headings: readonly [ScreenPoint, ScreenPoint, ScreenPoint],
): AboutGazes {
  if (portrait.width <= 0 || portrait.height <= 0) return ABOUT_STACKED_GAZES;

  const gaze = (heading: ScreenPoint): AboutGaze => ({
    yaw: Math.tanh((heading.x - portrait.x) / (portrait.width * 0.53)) * ABOUT_GAZE_LIMITS.yaw,
    // CSS Y grows downward. A positive rotation around X points +Z downward.
    pitch: Math.tanh((heading.y - portrait.y) / (portrait.height * 0.46)) * ABOUT_GAZE_LIMITS.pitch,
    roll: 0,
  });
  return [gaze(headings[0]), gaze(headings[1]), gaze(headings[2])];
}

export function getAboutGazePose(progress: number, gazes = ABOUT_STACKED_GAZES): AboutGaze {
  const p = normalizeProgress(progress);
  if (p <= FIRST_TURN[0]) return gazes[0];
  if (p >= SECOND_TURN[1]) return gazes[2];
  if (p >= FIRST_TURN[1] && p <= SECOND_TURN[0]) return gazes[1];
  const firstTurn = p < FIRST_TURN[1];
  const from = gazes[firstTurn ? 0 : 1];
  const to = gazes[firstTurn ? 1 : 2];
  const [start, end] = firstTurn ? FIRST_TURN : SECOND_TURN;
  const amount = ramp(p, start, end);
  return {
    yaw: mix(from.yaw, to.yaw, amount),
    pitch: mix(from.pitch, to.pitch, amount),
    roll: mix(from.roll, to.roll, amount),
  };
}

export function advanceAboutGaze(visible: AboutGaze, target: AboutGaze, elapsedMs: number): AboutGaze {
  if (visible.yaw === target.yaw && visible.pitch === target.pitch && visible.roll === target.roll) return target;
  const blend = 1 - Math.exp(-elapsedMs / 92);
  const yaw = mix(visible.yaw, target.yaw, blend);
  const pitch = mix(visible.pitch, target.pitch, blend);
  const roll = mix(visible.roll, target.roll, blend);
  return Math.hypot(target.yaw - yaw, target.pitch - pitch, target.roll - roll) < 0.0005
    ? target
    : { yaw, pitch, roll };
}

export function getAboutStoryFrame(progress: number): AboutStoryFrame {
  const p = normalizeProgress(progress);
  const first = ramp(p, ...FIRST_TURN);
  const second = ramp(p, ...SECOND_TURN);
  const interpolate = (a: number, b: number, c: number) => mix(mix(a, b, first), c, second);
  return {
    chapter: p < 0.34 ? 0 : p < 0.66 ? 1 : 2,
    reveals: [1 - ramp(p, 0.30, 0.34),
      ramp(p, 0.34, 0.38) * (1 - ramp(p, 0.62, 0.66)),
      ramp(p, 0.66, 0.70)],
    focusX: interpolate(0.34, 0.69, 0.48),
    focusY: interpolate(0.30, 0.48, 0.75),
    // Historical values kept for consumers of the story frame.
    yaw: interpolate(-0.15, 0.15, 0),
    pitch: interpolate(0.025, 0, -0.035),
  };
}

export function getAboutChapterDestination(
  index: AboutChapterIndex,
  current: AboutChapterIndex,
  pin?: { start: number; end: number },
) {
  if (index === current) return null;
  const progress = ABOUT_CHAPTER_TARGETS[index];
  return { progress, scrollTop: pin ? pin.start + (pin.end - pin.start) * progress : null };
}

type HapticDevice = { vibrate?: (duration: number) => boolean };

export function createAboutHaptics(device: HapticDevice) {
  let previousPulse = -Infinity;
  let scrollIntent = -Infinity;
  return {
    noteScrollIntent(now: number) { scrollIntent = now; },
    clearScrollIntent() { scrollIntent = -Infinity; },
    pulse(source: "selection" | "scroll", now: number, enabled: boolean, activated: boolean) {
      if (!enabled || !activated || typeof device.vibrate !== "function" || now - previousPulse < 300) return false;
      if (source === "scroll" && now - scrollIntent > 700) return false;
      previousPulse = now;
      try {
        return device.vibrate(source === "selection" ? 16 : 12);
      } catch {
        return false;
      }
    },
  };
}
