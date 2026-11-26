/**
 * Validación de un tap táctil, sin interferir con el scroll nativo.
 * No se ejecuta ninguna acción hasta recibir pointerup.
 */
export type HeroTouchContact = Readonly<{
  pointerId: number;
  x: number;
  y: number;
  timestamp: number;
}>;

export const HERO_TAP_MAX_DISTANCE_PX = 14;
export const HERO_TAP_MAX_DURATION_MS = 450;
export const HERO_TAP_HAPTIC_DURATION_MS = 35;

export function isHeroTouchTap(
  start: HeroTouchContact,
  end: HeroTouchContact,
): boolean {
  const duration = end.timestamp - start.timestamp;
  const dx = end.x - start.x;
  const dy = end.y - start.y;

  return (
    start.pointerId === end.pointerId &&
    Number.isFinite(duration) &&
    Number.isFinite(dx) &&
    Number.isFinite(dy) &&
    duration >= 0 &&
    duration <= HERO_TAP_MAX_DURATION_MS &&
    dx * dx + dy * dy <= HERO_TAP_MAX_DISTANCE_PX ** 2
  );
}

type HapticDevice = Readonly<{
  vibrate?: (duration: number) => boolean;
}>;

/** Mejora progresiva: Android compatible vibra; Safari y otros continúan sin error. */
export function vibrateHeroTap(
  reducedMotion: boolean,
  device: HapticDevice | undefined = typeof navigator === "undefined"
    ? undefined
    : navigator,
): boolean {
  if (reducedMotion || typeof device?.vibrate !== "function") return false;

  try {
    return device.vibrate(HERO_TAP_HAPTIC_DURATION_MS);
  } catch {
    return false;
  }
}
