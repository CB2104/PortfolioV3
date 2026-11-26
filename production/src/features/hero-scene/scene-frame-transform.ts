import type { HeroSceneNumber } from "./scene-transition-motion";

export type SceneFrameTransform = {
  zoom: number;
  offsetX: number;
  offsetY: number;
};

type SceneViewportFrames = {
  desktop: SceneFrameTransform;
  small: SceneFrameTransform;
};

export const SCENE_FRAME_BASE_ASPECT = 700 / 767;

// Static rest bounds of visible P3-C disks, including their effective radii.
const SCENE03_BOUNDS = { left: 0.95, right: 1199.05, top: 57.55, bottom: 1311.05, width: 1198, height: 1313 } as const;

/** Additional scale over each poster export; Scene 02 mobile is already closer. */
export const SCENE_FRAME_TRANSFORMS: Record<HeroSceneNumber, SceneViewportFrames> = {
  1: {
    desktop: { zoom: 1.1, offsetX: 0, offsetY: 0 },
    small: { zoom: 1.1, offsetX: 0, offsetY: 0 },
  },
  2: {
    desktop: { zoom: 1, offsetX: 0, offsetY: 0 },
    small: { zoom: 1, offsetX: 0, offsetY: 0 },
  },
  3: {
    desktop: { zoom: 1, offsetX: 0, offsetY: 0 },
    small: { zoom: 1, offsetX: 0, offsetY: 0 },
  },
};

const SCENE_FRAME_BASELINES = {
  1: {
    desktop: 700 / 767,
    small: 700 / 767,
  },
  2: {
    desktop: 1,
    small: 1,
  },
  3: {
    desktop: 1,
    small: 1,
  },
} as const;

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function interpolateSceneFrameTransform(
  from: SceneFrameTransform,
  to: SceneFrameTransform,
  progress: number,
): SceneFrameTransform {
  const amount = clamp01(progress);

  return {
    zoom: from.zoom + (to.zoom - from.zoom) * amount,
    offsetX: from.offsetX + (to.offsetX - from.offsetX) * amount,
    offsetY: from.offsetY + (to.offsetY - from.offsetY) * amount,
  };
}

/** Returns the canvas camera frame, including the cover scale for the stage aspect. */
export function getSceneFrameTransform(
  scene: HeroSceneNumber,
  isSmallViewport: boolean,
  stageAspect: number,
): SceneFrameTransform {
  if (scene === 3) {
    const b = SCENE03_BOUNDS;
    const width = (2 * (b.right - b.left)) / b.height;
    const height = (2 * (b.bottom - b.top)) / b.height;
    const zoom = Math.min((2.42 * stageAspect) / width, (0.975 * 2.42) / height);
    const centerX = (b.left + b.right - b.width) / b.height;
    const bottomY = 1 - (2 * b.bottom) / b.height;
    return { zoom, offsetX: -centerX * zoom / (2.42 * stageAspect), offsetY: 0.5 + bottomY * zoom / 2.42 };
  }
  const viewport = isSmallViewport ? "small" : "desktop";
  const baseFrame = SCENE_FRAME_TRANSFORMS[scene][viewport];
  const coverScale = Math.max(1, stageAspect / SCENE_FRAME_BASE_ASPECT);
  const zoom = baseFrame.zoom * coverScale;
  const baselineY = SCENE_FRAME_BASELINES[scene][viewport];

  return {
    zoom,
    offsetX: baseFrame.offsetX,
    // Keep the shirt/torso cutoff on the caption rule after cover and zoom.
    offsetY: baseFrame.offsetY + 0.5 - (baselineY - 0.5) * zoom,
  };
}

/** Returns the matching CSS frame; object-fit: cover supplies the stage cover scale. */
export function getScenePosterFrameTransform(
  scene: HeroSceneNumber,
  isSmallViewport: boolean,
  stageAspect: number,
): SceneFrameTransform {
  const viewport = isSmallViewport ? "small" : "desktop";
  const baseFrame = SCENE_FRAME_TRANSFORMS[scene][viewport];
  const canvasFrame = getSceneFrameTransform(scene, isSmallViewport, stageAspect);

  return {
    zoom: scene === 3 ? canvasFrame.zoom / Math.max(1, stageAspect / SCENE_FRAME_BASE_ASPECT) : baseFrame.zoom,
    offsetX: scene === 3 ? canvasFrame.offsetX : baseFrame.offsetX,
    offsetY: canvasFrame.offsetY,
  };
}

export function getSceneFrameCameraCenter(
  frame: SceneFrameTransform,
  cameraHeight: number,
  stageAspect: number,
) {
  return {
    x: (-frame.offsetX * cameraHeight * stageAspect) / frame.zoom,
    y: (frame.offsetY * cameraHeight) / frame.zoom,
  };
}

export function mapViewportPointToScene(
  point: { x: number; y: number },
  frame: SceneFrameTransform,
  cameraHeight: number,
  stageAspect: number,
) {
  const center = getSceneFrameCameraCenter(frame, cameraHeight, stageAspect);

  return {
    x: center.x + ((point.x - 0.5) * cameraHeight * stageAspect) / frame.zoom,
    y: center.y + ((0.5 - point.y) * cameraHeight) / frame.zoom,
  };
}

export function projectScenePointToViewport(
  point: { x: number; y: number },
  frame: SceneFrameTransform,
  cameraHeight: number,
  stageAspect: number,
) {
  return {
    x: 0.5 + (point.x * frame.zoom) / (cameraHeight * stageAspect) + frame.offsetX,
    y: 0.5 - (point.y * frame.zoom) / cameraHeight + frame.offsetY,
  };
}

export function projectSourcePointToScene(
  point: { x: number; y: number },
  sourceWidth: number,
  sourceHeight: number,
  cameraCenter: { x: number; y: number },
  cameraScale: number,
  cameraHeight: number,
  stageAspect: number,
) {
  const worldX = (2 * point.x) / sourceWidth - 1;
  const worldY = 1 - (2 * point.y) / sourceHeight;
  const worldCenterX = (2 * cameraCenter.x) / sourceWidth - 1;
  const worldCenterY = 1 - (2 * cameraCenter.y) / sourceHeight;
  const viewportX = 0.5 + (worldX - worldCenterX) / (cameraScale * stageAspect);
  const viewportY = 0.5 - (worldY - worldCenterY) / cameraScale;

  return {
    x: (viewportX - 0.5) * cameraHeight * stageAspect,
    y: (0.5 - viewportY) * cameraHeight,
  };
}

export function sceneFrameTransformToCss(frame: SceneFrameTransform) {
  return `translate(${frame.offsetX * 100}%, ${frame.offsetY * 100}%) scale(${frame.zoom})`;
}
