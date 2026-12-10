import gsap from "gsap";
import styles from "./Preloader.module.css";
import { getPreloaderGrid } from "./preloader-grid";
import { ENTRANCE_COLORS, ENTRANCE_TIMING, getCellChoreography } from "./preloader-choreography";

type PreloaderTimelineOptions = {
  root: HTMLDivElement;
  background: HTMLDivElement;
  gridContainer: HTMLDivElement;
  marker: HTMLDivElement;
  counter: HTMLSpanElement;
  logo: HTMLSpanElement;
  onComplete: () => void;
};

export function createPreloaderTimeline({
  root, background, gridContainer, marker, counter, logo, onComplete,
}: PreloaderTimelineOptions): gsap.core.Timeline {
  const width = root.clientWidth;
  const height = root.clientHeight;
  const { columns, rows, tileSize } = getPreloaderGrid(width, height);
  const tiles: HTMLDivElement[] = [];
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < columns * rows; i += 1) {
    const tile = document.createElement("div");
    tile.className = styles.tile;
    tile.style.width = `${tileSize}px`;
    tile.style.height = `${tileSize}px`;
    fragment.appendChild(tile);
    tiles.push(tile);
  }
  gridContainer.style.width = `${columns * tileSize}px`;
  gridContainer.style.height = `${rows * tileSize}px`;
  gridContainer.style.gridTemplateColumns = `repeat(${columns}, ${tileSize}px)`;
  gridContainer.replaceChildren(fragment);

  const row = Math.floor(rows / 2);
  const col = Math.floor(columns / 2);
  const offsets = width > 1024 ? [-4, -2, 0, 2, 4] : [-2, -1, 0, 1, 2];
  const stopIndices = offsets.map(offset => row * columns + col + offset);
  const centerIndex = row * columns + col;
  const stopSet = new Set(stopIndices);
  const rootBounds = root.getBoundingClientRect();
  const getTile = (index: number): HTMLDivElement => {
    const tile = tiles[index];
    if (!tile) throw new RangeError("Invalid preloader grid position.");
    return tile;
  };
  const getOffset = (index: number) => {
    const bounds = getTile(index).getBoundingClientRect();
    return { x: bounds.left - rootBounds.left, y: bounds.top - rootBounds.top };
  };
  const stopPositions = stopIndices.map(getOffset);
  const centerPosition = getOffset(centerIndex);
  gsap.set(tiles, { backgroundColor: ENTRANCE_COLORS.stage, scaleY: 1 });
  gsap.set(background, { autoAlpha: 1 });
  gsap.set(marker, { ...stopPositions[0], width: tileSize, height: tileSize, autoAlpha: 1 });
  gsap.set(logo, { autoAlpha: 0 });
  gsap.set(counter, { autoAlpha: 1 });
  counter.textContent = "0%";

  const timeline = gsap.timeline({ paused: true, onComplete });
  // A handful of white anchor cells are visible before the field starts to fill.
  gsap.set(stopIndices.map(getTile), { backgroundColor: ENTRANCE_COLORS.white });
  try {
    tiles.forEach((tile, index) => {
      if (stopSet.has(index)) return;
      const cell = getCellChoreography(Math.floor(index / columns), index % columns);
      if (cell.split) {
        // A short tonal glitch: change in velocity and a gray intermediate,
        // while staying perfectly aligned to the grid.
        const firstDuration = cell.duration * 0.30;
        timeline.to(tile, {
          backgroundColor: cell.intermediate,
          duration: firstDuration,
          ease: "power2.out",
        }, cell.start);
        timeline.to(tile, {
          backgroundColor: cell.target,
          duration: cell.duration - firstDuration,
          ease: "sine.inOut",
        }, cell.start + firstDuration);
      } else {
        timeline.to(tile, {
          backgroundColor: cell.target,
          duration: cell.duration,
          ease: "sine.inOut",
        }, cell.start);
      }
    });

    // Only the moving marker shows the current milestone. No permanent labels.
    const moves = [0.24, 0.56, 0.88, 1.20];
    moves.forEach((start, index) => {
      const fromIndex = stopIndices[index];
      const position = stopPositions[index + 1];
      if (fromIndex === undefined || !position) return;
      const fromTile = getTile(fromIndex);
      timeline.to(marker, { ...position, duration: 0.17, ease: "power2.inOut" }, start);
      timeline.call(() => { counter.textContent = `${(index + 1) * 25}%`; }, [], start + 0.17);
      timeline.to(fromTile, { backgroundColor: "#262626", duration: 0.28, ease: "sine.inOut" }, start + 0.10);
    });
    timeline.to(marker, { ...centerPosition, duration: 0.24, ease: "power2.inOut" }, 1.57);
    timeline.to(getTile(stopIndices[4] ?? centerIndex), {
      backgroundColor: "#000000", duration: 0.29, ease: "sine.inOut",
    }, 1.63);
    timeline.to(counter, { autoAlpha: 0, duration: 0.09 }, 1.78);
    timeline.to(logo, { autoAlpha: 1, duration: 0.12, ease: "power1.out" }, ENTRANCE_TIMING.logo);

    // No editorial wordmark is rendered. By the time the background disappears,
    // all tiles are opaque, so only the collapsing cells reveal the page.
    timeline.set(background, { autoAlpha: 0 }, ENTRANCE_TIMING.reveal);
    tiles.forEach((tile, index) => {
      if (index === centerIndex) return;
      const cell = getCellChoreography(Math.floor(index / columns), index % columns);
      timeline.to(tile, {
        scaleY: 0, transformOrigin: "top", duration: cell.exitDuration,
        ease: "power2.inOut",
      }, ENTRANCE_TIMING.reveal + cell.exitDelay);
    });
    timeline.to([getTile(centerIndex), marker], {
      scaleY: 0, transformOrigin: "top", duration: 0.29, ease: "power2.inOut",
    }, ENTRANCE_TIMING.centerExit);
    timeline.to(root, { autoAlpha: 0, duration: 0.05, ease: "none" }, ENTRANCE_TIMING.end - 0.05);
    return timeline.play(0);
  } catch (error) {
    timeline.kill();
    throw error;
  }
}
