/** A single reversible clock for the panel, stagger and glyph reveal. */
export const MOBILE_OPEN_MS = 600;
export const MOBILE_CLOSE_MS = 450;
export const MOBILE_QUERY = "(max-width: 800px), (max-height: 500px)";

export const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const segment = (progress: number, start: number, duration: number) =>
  clamp01((progress * MOBILE_OPEN_MS - start) / duration);
const easeOut = (p: number) => 1 - (1 - p) ** 3;

export function advanceMobileProgress(progress: number, target: 0 | 1, elapsed: number) {
  const distance = Math.max(0, elapsed) / (target === 1 ? MOBILE_OPEN_MS : MOBILE_CLOSE_MS);
  return clamp01(progress + (target === 1 ? distance : -distance));
}

export function mobilePanelProgress(progress: number) {
  return easeOut(segment(progress, 0, 300));
}

export function mobileRowProgress(progress: number, index: number, count: number) {
  // Cap the total stagger, including the longer directory on Projects.
  const delay = Math.min(42, 180 / Math.max(1, count - 1));
  return segment(progress, 90 + index * delay, 270);
}

export function mobileFooterProgress(progress: number) {
  return easeOut(segment(progress, 410, 190));
}

export function mobileGlyphCount(progress: number, count: number) {
  return Math.floor(clamp01(progress) * count);
}
