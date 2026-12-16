export type TransitionVariant = "grid-wave" | "matrix-scan" | "matrix-wave";
export type TransitionPhase = "cover" | "reveal";
export type TransitionPalette = Readonly<{
  black: string;
  carbon: string;
  graphite: string;
  gray: string;
  silver: string;
  white: string;
}>;

export const DEFAULT_PALETTE: TransitionPalette = {
  black: "#000000",
  carbon: "#262626",
  graphite: "#595959",
  gray: "#a6a6a6",
  silver: "#d9d9d9",
  white: "#ffffff",
};

export const TRANSITION_CONFIG = {
  "grid-wave": { desktop: 56, mobile: 32, cover: 270, reveal: 350, band: 0.36 },
  "matrix-scan": {
    desktop: 20,
    mobile: 16,
    cover: 240,
    reveal: 310,
    band: 0.25,
  },
  "matrix-wave": {
    desktop: 28,
    mobile: 20,
    cover: 400,
    reveal: 600,
    band: 0.39,
  },
} as const satisfies Record<
  TransitionVariant,
  {
    desktop: number;
    mobile: number;
    cover: number;
    reveal: number;
    band: number;
  }
>;

const STEPS = 64;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => n * n * (3 - 2 * n);

export function cellHash(row: number, column: number, salt = 0): number {
  let x =
    (Math.imul(row + 1, 374761393) ^
      Math.imul(column + 1, 668265263) ^
      salt) >>>
    0;
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}
const noise = (row: number, column: number, salt: number) =>
  cellHash(row, column, salt) / 4294967296;

type RGB = readonly [number, number, number];
function rgb(value: string, fallback: string): RGB {
  // The shared motion tokens use six-digit hex. Ignore unsupported CSS formats safely.
  const hex = /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}
function mix(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}
function paint(color: RGB, alpha = 1): string {
  return `rgba(${color[0]},${color[1]},${color[2]},${alpha.toFixed(3)})`;
}

type Tone = "graphite" | "gray" | "silver" | "white";
type Cell = { start: number; duration: number; tone: Tone; split: boolean };

/** A cell remains aligned to the grid. Only timing and luminance vary. */
function describeCell(
  variant: TransitionVariant,
  row: number,
  column: number,
  rows: number,
  columns: number,
): Cell {
  const diagonal = (row + column + 1) / (rows + columns);
  const scan = (row + 0.5) / rows;
  const individual = noise(row, column, 97);
  const cluster = noise(Math.floor(row / 2), Math.floor(column / 2), 19);
  const tone = noise(row, column, 151);
  const band = TRANSITION_CONFIG[variant].band;
  let position: number;
  let peak: Tone;
  let split: boolean;
  if (variant === "grid-wave") {
    // Coherent diagonal, broad soft edge, minimal variation.
    position = diagonal * 0.94 + individual * 0.06;
    peak = tone < 0.16 ? "gray" : "silver";
    split = false;
  } else if (variant === "matrix-scan") {
    // Almost row-locked timing, with a small encoded fringe along the scan.
    position = scan * 0.94 + individual * 0.06;
    peak =
      tone < 0.42
        ? "graphite"
        : tone < 0.78
          ? "gray"
          : tone < 0.97
            ? "silver"
            : "white";
    split = tone < 0.25;
  } else {
    // V3-inspired local clusters break up the diagonal without losing direction.
    position = diagonal * 0.73 + cluster * 0.19 + individual * 0.08;
    peak =
      tone < 0.23
        ? "graphite"
        : tone < 0.55
          ? "gray"
          : tone < 0.96
            ? "silver"
            : "white";
    split = tone < 0.36;
  }
  const duration = band * (0.82 + individual * 0.18);
  return { start: clamp(position) * (1 - band), duration, tone: peak, split };
}

/** Precompute tone ramps and per-cell timings once per navigation, not per frame. */
export function createTransitionField(
  variant: TransitionVariant,
  rows: number,
  columns: number,
  palette: TransitionPalette = DEFAULT_PALETTE,
) {
  const black = rgb(palette.black, DEFAULT_PALETTE.black);
  const carbon = rgb(palette.carbon, DEFAULT_PALETTE.carbon);
  const gray = rgb(palette.gray, DEFAULT_PALETTE.gray);
  const tones: Tone[] = ["graphite", "gray", "silver", "white"];
  const ramps = new Map<string, { cover: string[]; reveal: string[] }>();
  for (const tone of tones)
    for (const split of [false, true]) {
      const peak = rgb(palette[tone], DEFAULT_PALETTE[tone]);
      // Reveal is deliberately darker: avoid a second bright pulse on the way out.
      const revealPeak = mix(peak, gray, 0.45);
      const cover: string[] = [];
      const reveal: string[] = [];
      for (let step = 0; step <= STEPS; step++) {
        const t = step / STEPS;
        // The tile appears with a brief fade, then accumulates to an opaque black.
        const alpha = smooth(clamp(t / 0.22));
        const color = split
          ? t < 0.22
            ? peak
            : t < 0.52
              ? mix(peak, carbon, smooth((t - 0.22) / 0.3))
              : mix(carbon, black, smooth((t - 0.52) / 0.48))
          : mix(peak, black, smooth(t));
        cover.push(paint(color, alpha));
        const light = t < 0.4 ? smooth(t / 0.4) : 1 - smooth((t - 0.4) / 0.6);
        reveal.push(
          paint(
            mix(black, revealPeak, light * 0.72),
            1 - smooth(clamp((t - 0.25) / 0.75)),
          ),
        );
      }
      ramps.set(`${tone}:${split}`, { cover, reveal });
    }
  const cells = Array.from({ length: rows * columns }, (_, index) => {
    const cell = describeCell(
      variant,
      Math.floor(index / columns),
      index % columns,
      rows,
      columns,
    );
    const ramp = ramps.get(`${cell.tone}:${cell.split}`);
    if (!ramp) throw new Error("Missing transition ramp");
    return { ...cell, ramp };
  });
  const solid = paint(black);
  return {
    sample(
      phase: TransitionPhase,
      progress: number,
      row: number,
      column: number,
    ): string | null {
      const p = clamp(progress);
      if (p === 0) return phase === "cover" ? null : solid;
      if (p === 1) return phase === "cover" ? solid : null;
      const cell = cells[row * columns + column];
      if (!cell) return null;
      const local = (p - cell.start) / cell.duration;
      if (local <= 0) return phase === "cover" ? null : solid;
      if (local >= 1) return phase === "cover" ? solid : null;
      const step = Math.min(STEPS, Math.max(0, Math.round(local * STEPS)));
      return cell.ramp[phase][step] ?? null;
    },
  };
}

/** Convenience helper for isolated tests and previews; the renderer caches a field. */
export function cellColor(
  variant: TransitionVariant,
  phase: TransitionPhase,
  progress: number,
  row: number,
  column: number,
  rows: number,
  columns: number,
  palette: TransitionPalette = DEFAULT_PALETTE,
): string | null {
  return createTransitionField(variant, rows, columns, palette).sample(
    phase,
    progress,
    row,
    column,
  );
}
