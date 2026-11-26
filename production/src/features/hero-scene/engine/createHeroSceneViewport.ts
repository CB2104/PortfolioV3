import {
  getSceneFrameCameraCenter,
  type SceneFrameTransform,
} from "../scene-frame-transform";

import type { HeroRenderResources } from "./createHeroRenderResources";

type CreateHeroSceneViewportOptions = {
  resources: HeroRenderResources;
  cameraHeight: number;
  sourceWidth: number;
};

type DrawingSurfaceSize = {
  width: number;
  height: number;
  frame: SceneFrameTransform;
};

export function createHeroSceneViewport({
  resources,
  cameraHeight,
  sourceWidth,
}: CreateHeroSceneViewportOptions) {
  const { renderer, scene, camera, material, drawingBufferSize } = resources;

  function syncDotScale(zoom: number): void {
    material.uniforms.uPixelsPerSourcePixel.value =
      (drawingBufferSize.y / cameraHeight) * zoom * (2 / sourceWidth);
  }

  function configureCameraBounds(aspect: number): void {
    camera.left = (-cameraHeight * aspect) / 2;
    camera.right = (cameraHeight * aspect) / 2;
    camera.top = cameraHeight / 2;
    camera.bottom = -cameraHeight / 2;
  }

  function applyFrameTransform(
    frame: SceneFrameTransform,
    stageAspect: number,
  ): void {
    const cameraCenter = getSceneFrameCameraCenter(
      frame,
      cameraHeight,
      stageAspect,
    );

    camera.zoom = frame.zoom;
    camera.position.set(cameraCenter.x, cameraCenter.y, 5);

    camera.updateProjectionMatrix();
    syncDotScale(frame.zoom);
  }

  function syncDrawingSurface({
    width,
    height,
    frame,
  }: DrawingSurfaceSize): void {
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    renderer.setSize(width, height, false);
    renderer.getDrawingBufferSize(drawingBufferSize);

    material.uniforms.uBufferSize.value.copy(drawingBufferSize);

    syncDotScale(frame.zoom);
  }

  function render(): void {
    renderer.render(scene, camera);
  }

  return {
    configureCameraBounds,
    applyFrameTransform,
    syncDrawingSurface,
    render,
  };
}
