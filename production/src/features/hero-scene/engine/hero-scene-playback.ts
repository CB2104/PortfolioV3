
import {
  advanceVisibleElapsedMs,
  SCENE_HOLD_MS,
  SCENE_TRANSITION_MS,
} from "../scene-transition-motion";

export type HeroPlaybackStatus = "running" | "manual";

export function createHeroScenePlayback() {
  let status: HeroPlaybackStatus = "running";

  let visibleElapsedMs = 0;
  let transitionElapsedMs = 0;
  let lastFrameTimestamp: number | null = null;

  function setStatus(next: HeroPlaybackStatus): void {
    status = next;
    lastFrameTimestamp = null;
  }

  function resetFrameClock(): void {
    lastFrameTimestamp = null;
  }

  function consumeFrameDelta(now: number): number {
    const deltaMs =
      lastFrameTimestamp === null
        ? 0
        : Math.max(0, now - lastFrameTimestamp);

    lastFrameTimestamp = now;

    return deltaMs;
  }

  function advanceHold(
    deltaMs: number,
    interactionIsActive: boolean,
  ): boolean {
    visibleElapsedMs = advanceVisibleElapsedMs(
      visibleElapsedMs,
      deltaMs,
      true,
      interactionIsActive,
    );

    return visibleElapsedMs >= SCENE_HOLD_MS;
  }

  function resetHold(): void {
    visibleElapsedMs = 0;
  }

  function resumeAfterEntrance(): void {
    resetFrameClock();
    resetHold();
  }

  function startTransition(): void {
    transitionElapsedMs = 0;
  }

  function getTransitionProgress(): number {
    return Math.max(
      0,
      Math.min(
        1,
        transitionElapsedMs / SCENE_TRANSITION_MS,
      ),
    );
  }

  function advanceTransition(deltaMs: number): number {
    transitionElapsedMs += deltaMs;

    return getTransitionProgress();
  }

  function resetTransition(): void {
    transitionElapsedMs = 0;
  }

  function finishTransition(): void {
    resetHold();
    resetTransition();
  }

  return {
    get status(): HeroPlaybackStatus {
      return status;
    },

    setStatus,
    resetFrameClock,
    consumeFrameDelta,
    advanceHold,
    resetHold,
    resumeAfterEntrance,
    startTransition,
    getTransitionProgress,
    advanceTransition,
    resetTransition,
    finishTransition,
  };
}
