/** Seconds on the GSAP timeline; no global timeScale. */
export const ENTRANCE_TIMING = {
  logo: 1.87,
  reveal: 2.06,
  centerExit: 2.29,
  end: 2.64,
} as const;

export const ENTRANCE_COLORS = {
  stage: "#d9d9d9",
  white: "#ffffff",
  black: "#000000",
} as const;

// Integer hash, deterministic per coordinate. No randomness inside render loops.
function noise(row: number, col: number, salt: number): number {
  let x = (Math.imul(row + 1, 374761393) ^ Math.imul(col + 1, 668265263) ^ salt) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export function getCellChoreography(row: number, col: number) {
  const cluster = noise(Math.floor(row / 2), Math.floor(col / 2), 19);
  const individual = noise(row, col, 97);
  const rank = cluster * 0.64 + individual * 0.36;
  const tone = noise(row, col, 151);
  const start = 0.12 + rank * 1.33;
  const duration = 0.28 + noise(row, col, 229) * 0.15;
  const target = tone < 0.69 ? "#000000"
    : tone < 0.80 ? "#262626"
      : tone < 0.88 ? "#595959"
        : tone < 0.94 ? "#a6a6a6" : "#d9d9d9";
  return {
    start,
    duration,
    target,
    // One intermediate shade, never repeated white/black oscillations.
    intermediate: tone < 0.55 ? "#595959" : "#a6a6a6",
    split: tone < 0.88 && noise(row, col, 397) < 0.23,
    exitDelay: noise(row, col, 541) * 0.23,
    exitDuration: 0.22 + noise(row, col, 631) * 0.08,
  };
}
