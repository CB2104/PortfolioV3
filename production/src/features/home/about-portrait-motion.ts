import type { AboutChapterIndex } from "./about-story-motion";

export const PORTRAIT_POSES = [
  { yaw: 0, scale: 1, x: 0, y: 0, focus: 0 },
  { yaw: 3, scale: 0.95, x: 0.024, y: -0.013, focus: 0.68 },
  { yaw: -3, scale: 0.88, x: -0.014, y: 0.015, focus: 0 },
] as const;

type Pose = { readonly [K in keyof (typeof PORTRAIT_POSES)[0]]: number };
type Effect = Readonly<{ phase: number; weight: number }>;
export type PortraitFrame = Readonly<{ pose: Pose; effects: readonly [Effect, Effect, Effect] }>;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => value * value * (3 - 2 * value);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const off = { phase: 0, weight: 0 };

export const PORTRAIT_GESTURE_MS = [840, 720, 820] as const;

function blendPose(from: Pose, to: Pose, progress: number): Pose {
  const amount = smooth(progress);
  return {
    yaw: mix(from.yaw, to.yaw, amount),
    scale: mix(from.scale, to.scale, amount),
    x: mix(from.x, to.x, amount),
    y: mix(from.y, to.y, amount),
    focus: mix(from.focus, to.focus, amount),
  };
}

export function getPortraitRestFrame(chapter: AboutChapterIndex): PortraitFrame {
  return { pose: PORTRAIT_POSES[chapter], effects: [off, off, off] };
}

export function getPortraitTransitionFrame(from: PortraitFrame, chapter: AboutChapterIndex, progress: number): PortraitFrame {
  const t = clamp(progress);
  if (t === 0) return from;
  if (t === 1) return getPortraitRestFrame(chapter);
  const weight = Math.sin(Math.PI * t) ** 2;
  const carry = 1 - smooth(clamp(t * 3));
  const effect = (index: AboutChapterIndex): Effect => {
    const old = from.effects[index];
    const next = index === chapter ? weight : 0;
    const retained = old.weight * carry;
    return {
      phase: retained + next ? mix(old.phase, t, next / (retained + next)) : 0,
      weight: clamp(retained + next),
    };
  };
  return {
    pose: blendPose(from.pose, PORTRAIT_POSES[chapter], t),
    effects: [effect(0), effect(1), effect(2)],
  };
}

export function getPortraitScrollFrame(progress: number): PortraitFrame {
  if (progress <= 0.24) return getPortraitRestFrame(0);
  if (progress < 0.44) return getPortraitTransitionFrame(getPortraitRestFrame(0), 1, (progress - 0.24) / 0.20);
  if (progress <= 0.56) return getPortraitRestFrame(1);
  if (progress < 0.76) return getPortraitTransitionFrame(getPortraitRestFrame(1), 2, (progress - 0.56) / 0.20);
  return getPortraitRestFrame(2);
}

export const POINTER_REST_MS = 1100;

export function getPointerStrength(age: number): number {
  if (age < 100) return smooth(clamp(age / 100));
  if (age <= 150) return 1;
  if (age < 620) return mix(1, -0.12, smooth((age - 150) / 470));
  if (age < POINTER_REST_MS) return mix(-0.12, 0, smooth((age - 620) / 480));
  return 0;
}
