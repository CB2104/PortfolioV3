export { createParticleInteraction as createHeroParticleHover, particleInteractionConfig as heroHoverConfig } from "../../particles/particle-interaction";

/** Scene units per normalized About image unit; accounts for cover and zoom. */
export function getHoverSceneScale(cameraHeight: number, aspect: number, zoom: number): number {
  return (cameraHeight * Math.max(1, aspect) * 1.1) / zoom;
}

