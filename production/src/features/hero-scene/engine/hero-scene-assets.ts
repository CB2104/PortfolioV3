import type { SceneTransitionTarget } from "../scene-transition-motion";

export type Scene01PointFile = {
  width: number;
  height: number;
  sizes: number[];
  points: [x: number, y: number, diameter: number][];
};

export type ScenePointFile = {
  width: number;
  height: number;
  sizes: number[];
  sets: {
    person: [x: number, y: number, diameter: number][];
    desk: [x: number, y: number, diameter: number][];
    dashboard?: [x: number, y: number, diameter: number][];
  };
};

export type SceneParticleTarget = SceneTransitionTarget & {
  diameter: number;
};

export type SceneOneParticleBuffers = {
  positions: Float32Array;
  restPositions: Float32Array;
  diameters: Float32Array;
};

const SCENE_FOLDERS = { 1: "scene01", 2: "scene03", 3: "scene-p3c" } as const;

export function getScenePosterSources(scene: 1 | 2 | 3) {
  if (scene === 1) return { desktop: "/scene01/hero-paper.png", mobile: "/scene01/hero-paper.png" };
  const folder = SCENE_FOLDERS[scene];
  return { desktop: `/${folder}/desktop.png`, mobile: `/${folder}/mobile.png` };
}

export function getSecondaryScenePosterSources(
  isSmallViewport: boolean,
): readonly string[] {
  return ([2, 3] as const).map((scene) => getScenePosterSources(scene)[isSmallViewport ? "mobile" : "desktop"]);
}

export function preloadSecondaryScenePosters(
  isSmallViewport: boolean,
): void {
  const sources = getSecondaryScenePosterSources(isSmallViewport);

  for (const src of sources) {
    const image = new window.Image();

    // No competir con recursos críticos del primer render.
    image.fetchPriority = "low";
    image.src = src;
  }
}

export async function fetchHeroScenePoints(
  scene: 1 | 2 | 3,
  signal: AbortSignal,
): Promise<Response> {
  const folder = SCENE_FOLDERS[scene];
  const response = await fetch(`/${folder}/points.json`, { signal });

  if (!response.ok) {
    const message =
      scene === 1
        ? `No se pudieron cargar los puntos: ${response.status}`
        : `No se pudieron cargar los puntos de Scene 0${scene}: ${response.status}`;

    throw new Error(message);
  }

  return response;
}

export async function loadSecondaryScenePoints(
  scene: 2 | 3,
  signal: AbortSignal,
): Promise<ScenePointFile> {
  const response = await fetchHeroScenePoints(scene, signal);

  const data = await response.json() as ScenePointFile;
  const groups = [data?.sets?.person, data?.sets?.desk, data?.sets?.dashboard ?? []];
  if (!data || !validDimensions(data) || groups.some((points) => !validPoints(data, points)) ||
      groups.every((points) => points.length === 0)) {
    throw new Error(`Los puntos de Scene 0${scene} no tienen dimensiones, grupos o tamaños válidos.`);
  }
  return data;
}

function validDimensions(data: Pick<ScenePointFile, "width" | "height" | "sizes">): boolean {
  return Number.isFinite(data.width) && data.width > 0 &&
    Number.isFinite(data.height) && data.height > 0 &&
    Array.isArray(data.sizes) && data.sizes.length > 0 &&
    data.sizes.every((size) => Number.isFinite(size) && size > 0);
}

function validPoints(data: Pick<ScenePointFile, "width" | "height" | "sizes">, points: unknown): boolean {
  return Array.isArray(points) && points.every((point) => Array.isArray(point) && point.length === 3 &&
    Number.isFinite(point[0]) && point[0] >= 0 && point[0] <= data.width &&
    Number.isFinite(point[1]) && point[1] >= 0 && point[1] <= data.height && data.sizes.includes(point[2]));
}

export function createSceneOneParticleBuffers(
  data: Scene01PointFile,
  capacity = data.points.length,
): SceneOneParticleBuffers {
  if (!validDimensions(data) || !validPoints(data, data.points) || !data.points.length || capacity < data.points.length) {
    throw new Error("Los puntos de Scene 01 no tienen dimensiones, tamaños o capacidad válidos.");
  }
  const positions = new Float32Array(capacity * 3);
  const restPositions = new Float32Array(capacity * 3);
  const diameters = new Float32Array(capacity);

  data.points.forEach(([x, y, diameter], index) => {
    const positionIndex = index * 3;
    const sizeIndex = data.sizes.indexOf(diameter);

    positions[positionIndex] = (2 * x) / data.width - 1;

    positions[positionIndex + 1] = 1 - (2 * y) / data.height;

    positions[positionIndex + 2] = 0;

    restPositions[positionIndex] = positions[positionIndex];

    restPositions[positionIndex + 1] = positions[positionIndex + 1];

    diameters[index] = data.sizes[data.sizes.length - 1 - sizeIndex];

  });

  return {
    positions,
    restPositions,
    diameters,
  };
}

export function createSceneParticleTargets(
  data: ScenePointFile,
  deskFirst = false,
): SceneParticleTarget[] {
  const person = [
    ...data.sets.person.map(([x, y, diameter]) => ({
      x,
      y,
      diameter,
      group: "person" as const,
    })),
  ];
  const desk = [
    ...[...data.sets.desk, ...(data.sets.dashboard ?? [])].map(([x, y, diameter]) => ({
      x,
      y,
      diameter,
      group: "desk" as const,
    })),
  ];
  return deskFirst ? [...desk, ...person] : [...person, ...desk];
}

export function countSceneTargets(data: ScenePointFile | null): number {
  return data ? data.sets.person.length + data.sets.desk.length + (data.sets.dashboard?.length ?? 0) : 0;
}

/** Map visible sources in order, reserving evenly spaced targets for births. */
export async function mapHeroSceneTargets(
  source: { positions: Float32Array; diameters: Float32Array },
  targets: readonly SceneTransitionTarget[],
  map: (positions: Float32Array, targets: readonly SceneTransitionTarget[]) => Promise<Int32Array>,
): Promise<Int32Array> {
  const capacity = source.diameters.length;
  if (targets.length > capacity) throw new RangeError("Hero targets exceed particle capacity");
  const active: number[] = [];
  const inactive: number[] = [];
  source.diameters.forEach((diameter, slot) => (diameter > 0 ? active : inactive).push(slot));
  const births = Math.max(0, targets.length - active.length);
  const positions = new Float32Array(active.length * 3);
  active.forEach((slot, index) => positions.set(source.positions.subarray(slot * 3, slot * 3 + 3), index * 3));
  const mapping = new Int32Array(targets.length);
  const workerTargets: SceneTransitionTarget[] = [];
  const workerIndices: number[] = [];
  let nextBirth = 0;
  targets.forEach((target, index) => {
    if (nextBirth < births && index === Math.floor((nextBirth + 0.5) * targets.length / births)) {
      mapping[index] = inactive[nextBirth++];
    } else {
      workerIndices.push(index);
      workerTargets.push(target);
    }
  });
  if (workerTargets.length) {
    const mapped = await map(positions, workerTargets);
    workerIndices.forEach((targetIndex, index) => { mapping[targetIndex] = active[mapped[index]]; });
  }
  return mapping;
}
