import type { LocalizedText } from "../../../content/types";
import { createParticleInteraction, particleInteractionConfig } from "../../particles/particle-interaction";

export const durationMs = particleInteractionConfig.restAfterMs;
export const returnStartMs = particleInteractionConfig.returnStartMs;
export const sampleIntervalMs = 20;
export const contacts = [{ x: 0.40, y: 0.43 }, { x: 0.58, y: 0.57 }] as const;

// A fixed, small geometry in normalized units. No random seed or asset fetch.
const coordinates: number[] = [];
for (let row = -7; row <= 7; row += 1) {
  for (let column = -7; column <= 7; column += 1) {
    if (row * row + column * column > 49) continue;
    coordinates.push(0.5 + column * 0.043, 0.5 + row * 0.043, 0);
  }
}
export const pointCount = coordinates.length / 3;
const rest = Float32Array.from(coordinates);
let cachedFrames: Float32Array[] | undefined;

function getFrames(): Float32Array[] {
  if (cachedFrames) return cachedFrames;
  const model = createParticleInteraction(pointCount, 1);
  const positions = rest.slice();
  const diameters = new Float32Array(pointCount).fill(1);
  model.moveMany(rest, diameters, contacts, 1, 0);
  const frames = [positions.slice()];
  for (let time = sampleIntervalMs; time < durationMs; time += sampleIntervalMs) {
    model.advance(time, positions, rest, 1);
    frames.push(positions.slice());
  }
  // The final sample is exactly at rest, not an asymptotic approximation.
  model.advance(durationMs, positions, rest, 1);
  frames.push(positions.slice());
  cachedFrames = frames;
  return frames;
}

function clamp(value: number, max: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(max, value)) : 0;
}

export function sampleMotionStudy(timeMs: number, intensityPercent: number): Float32Array {
  const time = clamp(timeMs, durationMs);
  const gain = clamp(intensityPercent, 100) / 100;
  if (time === 0 || time === durationMs || gain === 0) return rest.slice();
  const frames = getFrames();
  const index = Math.floor(time / sampleIntervalMs);
  const fromTime = index * sampleIntervalMs;
  const toTime = Math.min(durationMs, fromTime + sampleIntervalMs);
  const amount = (time - fromTime) / (toTime - fromTime);
  const from = frames[index];
  const to = frames[index + 1];
  return rest.map((origin, i) => origin + ((from[i] + (to[i] - from[i]) * amount) - origin) * gain);
}

export function getMotionPhase(timeMs: number): "rest" | "dispersion" | "recovery" {
  if (timeMs <= 0 || timeMs >= durationMs || !Number.isFinite(timeMs)) return "rest";
  return timeMs < returnStartMs ? "dispersion" : "recovery";
}

export const motionStudyCopy = {
  prototype: { en: "Conceptual demo", es: "Demo conceptual" },
  caption: { en: "A controlled study of particle displacement, interpolation and recovery using the portfolio's shared particle interaction model. The geometry is illustrative, not a Hero scene.", es: "Estudio controlado del desplazamiento, la interpolación y la recuperación de partículas mediante el modelo de interacción compartido del portfolio. La geometría es ilustrativa, no una escena del Hero." },
  label: { en: "Particle displacement", es: "Desplazamiento de partículas" },
  play: { en: "Play study", es: "Reproducir" },
  stop: { en: "Stop", es: "Detener" },
  reset: { en: "Reset", es: "Restablecer" },
  intensity: { en: "Visual intensity", es: "Intensidad visual" },
  time: { en: "Timeline", es: "Línea temporal" },
  points: { en: "Points", es: "Puntos" },
  rest: { en: "Rest", es: "Reposo" },
  dispersion: { en: "Dispersion", es: "Dispersión" },
  recovery: { en: "Recovery", es: "Recuperación" },
  reduced: { en: "Reduced motion: explore still frames with the timeline.", es: "Movimiento reducido: explora fotogramas estáticos con la línea temporal." },
  principle: { en: "Two fixed contact points apply local impulses. The shared model eases each offset back to its original position. Intensity scales the displayed offset, not the physics; the timeline lets you inspect the interpolated frames.", es: "Dos puntos de contacto fijos aplican impulsos locales. El modelo compartido suaviza el retorno de cada desplazamiento a su posición original. La intensidad escala el desplazamiento visual, no la física; la línea temporal permite inspeccionar los fotogramas interpolados." },
  noScript: { en: "The initial geometry is visible without JavaScript. Enable it to explore the study.", es: "La geometría inicial es visible sin JavaScript. Actívalo para explorar el estudio." },
} satisfies Record<string, LocalizedText>;
