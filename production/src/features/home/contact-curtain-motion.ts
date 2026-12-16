/** Pure geometry and scrub mapping for the About → Contact boundary. */
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function getContactCurtainGeometry(viewport: number, header: number, safeBand: number, compact: boolean) {
  if (![viewport, header, safeBand].every(Number.isFinite)) return { height: 0, distance: 1 };
  const usable = Math.max(0, viewport - Math.max(0, header));
  if (usable < 120 || safeBand < 24) return { height: 0, distance: 1 };
  return {
    // Never cover the form or any interactive element. Leave a focus-ring margin.
    height: Math.max(0, Math.floor(Math.min(safeBand, usable * (compact ? 0.32 : 0.42)))),
    distance: Math.max(1, Math.round(Math.min(usable * (compact ? 0.40 : 0.52), compact ? 220 : 440))),
  };
}

export function getContactCurtainFrame(progress: number) {
  const p = Number.isFinite(progress) ? clamp(progress, 0, 1) : 1;
  const headline = clamp((p - 0.28) / 0.68, 0, 1);
  return {
    curtainInset: p * 100,
    headlineInset: Math.pow(1 - headline, 2) * 100,
  };
}
