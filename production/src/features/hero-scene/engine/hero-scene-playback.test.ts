import { describe, expect, it } from "vitest";
import { SCENE_HOLD_MS, SCENE_TRANSITION_MS } from "../scene-transition-motion";
import { createHeroScenePlayback } from "./hero-scene-playback";

describe("createHeroScenePlayback", () => {
  it("calcula deltas sin acumular tiempo oculto", () => {
    const clock = createHeroScenePlayback();

    expect(clock.consumeFrameDelta(100)).toBe(0);
    expect(clock.consumeFrameDelta(116)).toBe(16);

    clock.resetFrameClock();
    expect(clock.consumeFrameDelta(5000)).toBe(0);
    expect(clock.consumeFrameDelta(5017)).toBe(17);
  });

  it("detiene la espera durante la interacción", () => {
    const clock = createHeroScenePlayback();

    expect(clock.advanceHold(SCENE_HOLD_MS - 1, false)).toBe(false);
    expect(clock.advanceHold(100, true)).toBe(false);
    expect(clock.advanceHold(1, false)).toBe(true);
  });

  it("normaliza y reinicia el progreso de transición", () => {
    const clock = createHeroScenePlayback();

    clock.startTransition();
    expect(clock.advanceTransition(SCENE_TRANSITION_MS / 2)).toBe(0.5);
    expect(clock.advanceTransition(SCENE_TRANSITION_MS)).toBe(1);

    clock.finishTransition();
    expect(clock.getTransitionProgress()).toBe(0);
    expect(clock.advanceHold(0, false)).toBe(false);
  });

  it("reinicia el delta al cambiar el estado de reproducción", () => {
    const clock = createHeroScenePlayback();
    clock.consumeFrameDelta(100);
    clock.consumeFrameDelta(115);

    clock.setStatus("manual");
    expect(clock.status).toBe("manual");
    expect(clock.consumeFrameDelta(2000)).toBe(0);
  });
});
