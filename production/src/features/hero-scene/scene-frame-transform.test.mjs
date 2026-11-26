import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  getSceneFrameCameraCenter,
  getSceneFrameTransform,
  getScenePosterFrameTransform,
  interpolateSceneFrameTransform,
  mapViewportPointToScene,
  projectScenePointToViewport,
  projectSourcePointToScene,
  SCENE_FRAME_TRANSFORMS,
  SCENE_FRAME_BASE_ASPECT,
} from "./scene-frame-transform.ts";

test("Scene 01 uses the requested larger frame while Scene 02 keeps its own base framing", () => {
  assert.equal(SCENE_FRAME_TRANSFORMS[1].desktop.zoom, 1.1);
  assert.equal(SCENE_FRAME_TRANSFORMS[2].desktop.zoom, 1);
});

test("Scene 02 has a separate close crop for its already enlarged mobile export", () => {
  assert.equal(SCENE_FRAME_TRANSFORMS[1].small.zoom, 1.1);
  assert.equal(SCENE_FRAME_TRANSFORMS[2].small.zoom, 1);
});

test("Scene 03 anchors its real particle extents and preserves pointer mapping", () => {
  const asset = JSON.parse(readFileSync(new URL("../../../public/scene-p3c/points.json", import.meta.url), "utf8"));
  const points = Object.values(asset.sets).flat();
  const bounds = {
    left: Math.min(...points.map(([x, , d]) => x - d / 2)),
    right: Math.max(...points.map(([x, , d]) => x + d / 2)),
    top: Math.min(...points.map(([, y, d]) => y - d / 2)),
    bottom: Math.max(...points.map(([, y, d]) => y + d / 2)),
  };
  for (const aspect of [0.55, 0.75, SCENE_FRAME_BASE_ASPECT, 1.2, 2]) {
    const frame = getSceneFrameTransform(3, false, aspect);
    const project = (x, y) => projectScenePointToViewport({ x: (2 * x - asset.width) / asset.height, y: 1 - 2 * y / asset.height }, frame, 2.42, aspect);
    const left = project(bounds.left, 0).x;
    const right = project(bounds.right, 0).x;
    const top = project(0, bounds.top).y;
    const bottom = project(0, bounds.bottom).y;
    assert.ok(left >= -0.00001 && right <= 1.00001 && top >= 0.024 && Math.abs(bottom - 1) < 0.00001);
    if (aspect === SCENE_FRAME_BASE_ASPECT) {
      assert.ok(frame.zoom > 1.20 && frame.zoom < 1.23);
      assert.ok(left < 0.001 && right > 0.999);
    }
    const point = { x: 0.2, y: 0.3 };
    const restored = mapViewportPointToScene(projectScenePointToViewport(point, frame, 2.42, aspect), frame, 2.42, aspect);
    assert.ok(Math.abs(restored.x - point.x) < 1e-9 && Math.abs(restored.y - point.y) < 1e-9);
    const poster = getScenePosterFrameTransform(3, false, aspect);
    assert.ok(Math.abs(poster.zoom * Math.max(1, aspect / SCENE_FRAME_BASE_ASPECT) - frame.zoom) < 1e-9);
    assert.equal(poster.offsetX, frame.offsetX);
    assert.equal(poster.offsetY, frame.offsetY);
    assert.ok(Math.abs(frame.zoom - getSceneFrameTransform(3, false, aspect + 0.0001).zoom) < 0.001);
  }
});

test("Legacy square-source camera projection centers at (627, 627) with scale 2", () => {
  const center = projectSourcePointToScene(
    { x: 627, y: 627 },
    1254,
    1254,
    { x: 627, y: 627 },
    2,
    2.42,
    SCENE_FRAME_BASE_ASPECT,
  );
  const offset = projectSourcePointToScene(
    { x: 752, y: 727 },
    1254,
    1254,
    { x: 627, y: 627 },
    2,
    2.42,
    SCENE_FRAME_BASE_ASPECT,
  );

  assert.ok(Math.abs(center.x) < 1e-9);
  assert.ok(Math.abs(center.y) < 1e-9);
  assert.ok(Math.abs(offset.x - (250 * 2.42) / (1254 * 2)) < 1e-9);
  assert.ok(Math.abs(offset.y - (-200 * 2.42) / (1254 * 2)) < 1e-9);
});

test("responsive poster and canvas frames align the selected crop with the caption rule", () => {
  const cameraHeight = 2.42;
  const anchorFractions = [
    { scene: 1, small: false, fraction: 700 / 767 },
    { scene: 1, small: true, fraction: 700 / 767 },
    { scene: 2, small: false, fraction: 1 },
    { scene: 2, small: true, fraction: 1 },
  ];

  for (const profile of anchorFractions) {
    for (const stageAspect of [SCENE_FRAME_BASE_ASPECT, 0.96]) {
      const cameraFrame = getSceneFrameTransform(
        profile.scene,
        profile.small,
        stageAspect,
      );
      const posterFrame = getScenePosterFrameTransform(
        profile.scene,
        profile.small,
        stageAspect,
      );
      const coverScale = Math.max(1, stageAspect / SCENE_FRAME_BASE_ASPECT);
      const worldY = cameraHeight * (0.5 - profile.fraction);
      const projectedAnchor = projectScenePointToViewport(
        { x: 0, y: worldY },
        cameraFrame,
        cameraHeight,
        stageAspect,
      );

      assert.ok(Math.abs(cameraFrame.zoom - posterFrame.zoom * coverScale) < 1e-6);
      assert.equal(cameraFrame.offsetY, posterFrame.offsetY);
      assert.ok(Math.abs(projectedAnchor.y - 1) < 1e-6);
    }
  }
});

test("the frame transition interpolates zoom and offsets without jumps", () => {
  const from = SCENE_FRAME_TRANSFORMS[1].desktop;
  const to = SCENE_FRAME_TRANSFORMS[2].desktop;
  const start = interpolateSceneFrameTransform(from, to, 0);
  const middle = interpolateSceneFrameTransform(from, to, 0.5);
  const end = interpolateSceneFrameTransform(from, to, 1);

  assert.deepEqual(start, from);
  assert.ok(Math.abs(middle.zoom - 1.05) < 1e-9);
  assert.deepEqual(end, to);
});

test("canvas camera and inverse pointer mapping agree with the poster frame", () => {
  const frame = { zoom: 1.35, offsetX: -0.012, offsetY: 0.018 };
  const cameraHeight = 2.42;
  const stageAspect = 700 / 767;
  const scenePoint = { x: 0.31, y: -0.42 };
  const cameraCenter = getSceneFrameCameraCenter(frame, cameraHeight, stageAspect);
  const viewportPoint = projectScenePointToViewport(
    scenePoint,
    frame,
    cameraHeight,
    stageAspect,
  );
  const pointerPoint = mapViewportPointToScene(
    viewportPoint,
    frame,
    cameraHeight,
    stageAspect,
  );

  assert.ok(Math.abs(cameraCenter.x - 0.012 * cameraHeight * stageAspect / frame.zoom) < 1e-6);
  assert.ok(Math.abs(cameraCenter.y - 0.0322666667) < 1e-6);
  assert.ok(Math.abs(pointerPoint.x - scenePoint.x) < 1e-6);
  assert.ok(Math.abs(pointerPoint.y - scenePoint.y) < 1e-6);
});
