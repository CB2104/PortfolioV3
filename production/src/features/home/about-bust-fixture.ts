import type { AboutBustPoint, AboutBustV1, BustVector } from "./about-bust-asset";

// An asymmetric geometric bust for engineering checks. Coordinates are local meters.
const parts: readonly {
  center: BustVector; radius: BustVector; count: number; tone: number; region: number; weight: number;
}[] = [
  { center: [0, 0.092, -0.016], radius: [0.078, 0.112, 0.083], count: 1800, tone: 0.57, region: 0, weight: 1 },
  { center: [0, -0.004, -0.023], radius: [0.044, 0.069, 0.048], count: 440, tone: 0.42, region: 1, weight: 0.7 },
  { center: [0, -0.075, -0.026], radius: [0.122, 0.046, 0.059], count: 750, tone: 0.31, region: 1, weight: 0.55 },
  { center: [0.008, 0.09, 0.069], radius: [0.023, 0.031, 0.044], count: 270, tone: 0.84, region: 2, weight: 1 },
  { center: [-0.034, 0.117, 0.062], radius: [0.030, 0.011, 0.022], count: 130, tone: 0.91, region: 2, weight: 0.9 },
  { center: [0.039, 0.126, 0.057], radius: [0.022, 0.014, 0.018], count: 110, tone: 0.69, region: 2, weight: 0.9 },
  { center: [0.071, 0.08, -0.012], radius: [0.018, 0.032, 0.028], count: 190, tone: 0.53, region: 3, weight: 0.9 },
  { center: [-0.076, 0.072, -0.019], radius: [0.017, 0.026, 0.021], count: 165, tone: 0.63, region: 3, weight: 0.9 },
];

export function createAboutBustFixture(): AboutBustV1 {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  const points: AboutBustPoint[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const rounded = (value: number) => Number(value.toFixed(6));

  for (const part of parts) {
    for (let index = 0; index < part.count; index++) {
      const y = 1 - (2 * (index + 0.5)) / part.count;
      const ring = Math.sqrt(1 - y * y);
      const angle = index * goldenAngle;
      const unit = [ring * Math.cos(angle), y, ring * Math.sin(angle)];
      const position = unit.map((axis, i) => rounded(part.center[i] + axis * part.radius[i]));
      const interior = parts.some((other) => other !== part &&
        position.reduce((sum, axis, i) => sum + ((axis - other.center[i]) / other.radius[i]) ** 2, 0) < 0.99);
      if (interior) continue;

      const normal = unit.map((axis, i) => axis / part.radius[i]);
      const length = Math.hypot(...normal);
      const tone = rounded(part.tone * (0.87 + 0.13 * Math.cos(angle + y * 17)));
      position.forEach((axis, i) => {
        min[i] = Math.min(min[i], axis);
        max[i] = Math.max(max[i], axis);
      });
      points.push([
        position[0], position[1], position[2],
        rounded(normal[0] / length), rounded(normal[1] / length), rounded(normal[2] / length),
        tone, part.region, part.weight,
      ]);
    }
  }
  return { version: 1, bounds: { min, max }, points };
}
