export type BustVector = readonly [number, number, number];
export type AboutBustBounds = Readonly<{ min: BustVector; max: BustVector }>;
export type AboutBustPoint = readonly [
  x: number, y: number, z: number,
  nx: number, ny: number, nz: number,
  tone: number, region: number, weight: number,
];

export type AboutBustV1 = Readonly<{
  version: 1;
  bounds: AboutBustBounds;
  points: readonly AboutBustPoint[];
}>;

export type AboutBust = Readonly<{
  bounds: AboutBustBounds;
  positions: Float32Array;
  normals: Float32Array;
  // tone, region, weight
  appearance: Float32Array;
}>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNumericRow(value: unknown, length: number): value is number[] {
  return Array.isArray(value) && value.length === length && value.every(Number.isFinite);
}

export function decodeAboutBust(value: unknown): AboutBust {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.bounds)) {
    throw new Error("Expected a version 1 About bust");
  }
  const { min, max } = value.bounds;
  if (!isNumericRow(min, 3) || !isNumericRow(max, 3) ||
      min.some((axis, index) => axis > max[index]) || min.every((axis, index) => axis === max[index])) {
    throw new Error("Invalid About bust bounds");
  }
  const { points } = value;
  if (!Array.isArray(points) || points.length === 0) throw new Error("Missing About bust points");

  const positions = new Float32Array(points.length * 3);
  const normals = new Float32Array(positions.length);
  const appearance = new Float32Array(positions.length);
  const boundsTolerance = 0.000001;

  points.forEach((row: unknown, index) => {
    if (!isNumericRow(row, 9)) throw new Error(`Invalid About bust row ${index}`);
    const [x, y, z, nx, ny, nz, tone, region, weight] = row;
    if ([x, y, z].some((axis, i) => axis < min[i] - boundsTolerance || axis > max[i] + boundsTolerance) ||
        Math.abs(Math.hypot(nx, ny, nz) - 1) > 0.002 ||
        tone < 0 || tone > 1 || !Number.isInteger(region) || weight < 0 || weight > 1) {
      throw new Error(`Invalid About bust attributes at row ${index}`);
    }
    const offset = index * 3;
    positions.set([x, y, z], offset);
    normals.set([nx, ny, nz], offset);
    appearance.set([tone, region, weight], offset);
  });

  return {
    bounds: { min: [min[0], min[1], min[2]], max: [max[0], max[1], max[2]] },
    positions, normals, appearance,
  };
}

/** Compare the original JSON numbers before packing GPU attributes into Float32. */
export function decodeAboutPhotoTone(base: unknown, variant: unknown): AboutBust {
  const bust = decodeAboutBust(base);
  const original = base as AboutBustV1;
  if (!isRecord(variant) || variant.version !== 1 || !isRecord(variant.bounds) ||
      !Array.isArray(variant.points) || variant.points.length !== original.points.length) {
    throw new Error("Photo tone must use the original About bust schema and row count");
  }

  for (const axis of ["min", "max"] as const) {
    const extent = variant.bounds[axis];
    if (!isNumericRow(extent, 3) || extent.some((value, index) => value !== original.bounds[axis][index])) {
      throw new Error("Photo tone changed the About bust bounds");
    }
  }

  variant.points.forEach((row: unknown, index) => {
    const reference = original.points[index];
    if (!isNumericRow(row, 9) || row[6] < 0 || row[6] > 1 ||
        row.some((value, column) => column !== 6 && value !== reference[column])) {
      throw new Error(`Photo tone changed the About bust contract at row ${index}`);
    }
    bust.appearance[index * 3] = row[6];
  });
  return bust;
}
