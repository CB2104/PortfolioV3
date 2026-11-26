import gsap from "gsap";

import styles from "./Preloader.module.css";

const DESKTOP_BREAKPOINT = 1024;
const DESKTOP_TILE_SIZE = 80;
const MOBILE_TILE_SIZE = 40;

const TIMING = {
  moveStart: 0.12,
  moveInterval: 0.33,
  moveDuration: 0.3,
  logoReveal: 1.42,
  revealStart: 1.56,
  centerCollapse: 1.78,
  exitStart: 2,
  exitDuration: 0.1,
} as const;

type Grid = {
  tiles: HTMLDivElement[];
  columns: number;
  rows: number;
  tileSize: number;
};

type PreloaderTimelineOptions = {
  root: HTMLDivElement;
  background: HTMLDivElement;
  gridContainer: HTMLDivElement;
  marker: HTMLDivElement;
  logo: HTMLSpanElement;
  onComplete: () => void;
};

function getOddCount(dimension: number, targetSize: number): number {
  const count = Math.max(5, Math.floor(dimension / targetSize));

  return count % 2 === 0 ? count - 1 : count;
}

function createGrid(
  container: HTMLDivElement,
  width: number,
  height: number,
): Grid {
  const isDesktop = width > DESKTOP_BREAKPOINT;

  const targetSize = isDesktop ? DESKTOP_TILE_SIZE : MOBILE_TILE_SIZE;

  const columns = getOddCount(width, targetSize) + 2;
  const rows = getOddCount(height, targetSize) + 2;

  const tileSize = Math.min(width / (columns - 2), height / (rows - 2));

  const fragment = document.createDocumentFragment();
  const tiles: HTMLDivElement[] = [];

  for (let index = 0; index < columns * rows; index += 1) {
    const tile = document.createElement("div");

    tile.className = styles.tile;
    tile.style.width = `${tileSize}px`;
    tile.style.height = `${tileSize}px`;

    fragment.appendChild(tile);
    tiles.push(tile);
  }

  container.style.width = `${columns * tileSize}px`;
  container.style.height = `${rows * tileSize}px`;
  container.style.gridTemplateColumns = `repeat(${columns}, ${tileSize}px)`;

  container.replaceChildren(fragment);

  return {
    tiles,
    columns,
    rows,
    tileSize,
  };
}

function getTile(grid: Grid, row: number, column: number): HTMLDivElement {
  const tile = grid.tiles[row * grid.columns + column];

  if (!tile) {
    throw new RangeError("Invalid preloader grid position.");
  }

  return tile;
}

function configureStop(tile: HTMLDivElement, text: string): void {
  tile.classList.add(styles.stopTile);
  tile.textContent = text;
}

export function createPreloaderTimeline({
  root,
  background,
  gridContainer,
  marker,
  logo,
  onComplete,
}: PreloaderTimelineOptions): gsap.core.Timeline {
  const width = root.clientWidth;
  const height = root.clientHeight;

  const grid = createGrid(gridContainer, width, height);

  const isDesktop = width > DESKTOP_BREAKPOINT;
  const centerRow = Math.floor(grid.rows / 2);
  const centerColumn = Math.floor(grid.columns / 2);

  // Cinco posiciones simétricas.
  // En móvil conservamos el espacio de una celda.
  const offsets = isDesktop ? [-4, -2, 0, 2, 4] : [-2, -1, 0, 1, 2];

  const firstStop = getTile(grid, centerRow, centerColumn + offsets[0]);

  const secondStop = getTile(grid, centerRow, centerColumn + offsets[1]);

  const centerStop = getTile(grid, centerRow, centerColumn);

  const fourthStop = getTile(grid, centerRow, centerColumn + offsets[3]);

  const fifthStop = getTile(grid, centerRow, centerColumn + offsets[4]);

  // Valores anclados a sus bloques.
  configureStop(firstStop, "0%");
  configureStop(secondStop, "25%");
  configureStop(centerStop, "");
  configureStop(fourthStop, "75%");
  configureStop(fifthStop, "100%");

  const stops = [firstStop, secondStop, centerStop, fourthStop, fifthStop];

  const fadingTiles = grid.tiles.filter((tile) => !stops.includes(tile));

  const collapsingTiles = grid.tiles.filter((tile) => tile !== centerStop);

  const rootBounds = root.getBoundingClientRect();

  function getOffset(tile: HTMLElement) {
    const bounds = tile.getBoundingClientRect();

    return {
      x: bounds.left - rootBounds.left,
      y: bounds.top - rootBounds.top,
    };
  }

  const css = getComputedStyle(root);

  const highlight = css.getPropertyValue("--preloader-highlight").trim();

  // El marco empieza sobre el bloque 0%.
  gsap.set(marker, {
    ...getOffset(firstStop),
    width: grid.tileSize,
    height: grid.tileSize,
    autoAlpha: 1,
  });

  gsap.set(logo, {
    autoAlpha: 0,
  });

  gsap.set(fadingTiles, {
    opacity: 0,
  });

  const timeline = gsap.timeline({
    onComplete,
  });

  // Formación rápida de la cuadrícula.
  timeline.to(
    fadingTiles,
    {
      opacity: 1,
      duration: 0.12,
      stagger: {
        amount: 0.18,
        from: "random",
      },
    },
    0,
  );

  // Trayectoria:
  // 0% -> 25% -> 75% -> 100% -> centro CB.
  const movements = [
    {
      tile: secondStop,
      start: TIMING.moveStart,
    },
    {
      tile: fourthStop,
      start: TIMING.moveStart + TIMING.moveInterval,
    },
    {
      tile: fifthStop,
      start: TIMING.moveStart + TIMING.moveInterval * 2,
    },
    {
      tile: centerStop,
      start: TIMING.moveStart + TIMING.moveInterval * 3,
    },
  ];

  for (const movement of movements) {
    timeline.to(
      marker,
      {
        ...getOffset(movement.tile),
        duration: TIMING.moveDuration,
        ease: "sine.inOut",
      },
      movement.start,
    );
  }

  // Los bloques recorridos cambian de tono.
  const visitedStops = [
    { tile: firstStop, at: 0.45 },
    { tile: secondStop, at: 0.78 },
    { tile: fourthStop, at: 1.11 },
    { tile: fifthStop, at: 1.44 },
  ];

  for (const stop of visitedStops) {
    timeline.to(
      stop.tile,
      {
        backgroundColor: highlight,
        outlineColor: highlight,
        duration: 0.1,
      },
      stop.at,
    );
  }

  // Al llegar al centro aparece CB.
  timeline.to(
    logo,
    {
      autoAlpha: 1,
      duration: 0.14,
      ease: "power1.out",
    },
    TIMING.logoReveal,
  );

  // La superficie desaparece detrás de
  // los bloques, revelando la página.
  timeline.set(background, { autoAlpha: 0 }, TIMING.revealStart);

  timeline.to(
    collapsingTiles,
    {
      scaleY: 0,
      transformOrigin: "top",
      duration: 0.28,
      ease: "power2.inOut",
      stagger: {
        amount: 0.17,
        from: "random",
      },
    },
    TIMING.revealStart,
  );

  // El centro con el logo es el último
  // elemento que se cierra.
  timeline.to(
    [centerStop, marker],
    {
      scaleY: 0,
      transformOrigin: "top",
      duration: 0.22,
      ease: "power2.inOut",
    },
    TIMING.centerCollapse,
  );

  // Fin exacto de la timeline: 2.10 s.
  timeline.to(
    root,
    {
      autoAlpha: 0,
      duration: TIMING.exitDuration,
      ease: "none",
    },
    TIMING.exitStart,
  );

  timeline.timeScale(1.25);

  return timeline;
}
