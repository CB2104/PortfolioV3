import { isHeroTouchTap } from "../hero-scene/engine/hero-scene-mobile-tap";
import { createParticlePointerInput } from "../particles/particle-pointer-input";
import { createAboutPortraitRenderer } from "./about-portrait-renderer";
import {
  getPointerStrength,
  getPortraitScrollFrame,
  getPortraitTransitionFrame,
  POINTER_REST_MS,
  PORTRAIT_GESTURE_MS,
  type PortraitFrame,
} from "./about-portrait-motion";
import { getAboutStoryFrame, type AboutChapterIndex } from "./about-story-motion";

type Options = {
  stage: HTMLDivElement;
  canvas: HTMLCanvasElement;
  signal: AbortSignal;
  getProgress: () => number;
  takeOriginEntrance: () => boolean;
  onReady: (ready: boolean) => void;
};

type Transition = { from: PortraitFrame; chapter: AboutChapterIndex; started: number };

export async function createAboutMobilePortrait({ stage, canvas, signal, getProgress, takeOriginEntrance, onReady }: Options) {
  const response = await fetch("/about/portrait-volume.json", { signal });
  if (!response.ok) throw new Error("About portrait unavailable");
  const payload: unknown = await response.json();
  if (signal.aborted) return;
  const context = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!context) return;

  const renderer = createAboutPortraitRenderer(canvas, context, payload);
  const events = new AbortController();
  const eventSignal = events.signal;
  let progress = getProgress();
  let displayed = getPortraitScrollFrame(progress);
  let transition: Transition | null = null;
  let visible = false;
  let hasSize = false;
  let lastSize = "";
  let ready = false;
  let disposed = false;
  let contextLost = false;
  let frame = 0;
  let tapStarted = -Infinity;
  let pointerX = 0;
  let pointerY = 0;

  function canDraw() {
    return !signal.aborted && !disposed && visible && hasSize && !document.hidden && !contextLost;
  }

  function schedule() {
    if (canDraw() && !frame) frame = requestAnimationFrame(draw);
  }

  const input = createParticlePointerInput({
    stage, signal: eventSignal, canInteract: canDraw, schedule,
    onSingleTap(start, end) {
      if (!isHeroTouchTap(start, end)) return;
      const bounds = stage.getBoundingClientRect();
      const side = Math.min(bounds.width, bounds.height);
      if (!side || end.x < bounds.left || end.x >= bounds.right || end.y < bounds.top || end.y >= bounds.bottom) return;
      pointerX = (end.x - bounds.left - bounds.width / 2) / side;
      pointerY = (bounds.top + bounds.height / 2 - end.y) / side;
      tapStarted = end.timestamp;
    },
  });

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    transition = null;
    tapStarted = -Infinity;
    input.clear();
  }

  function draw(now: number) {
    frame = 0;
    if (!canDraw()) return;
    if (takeOriginEntrance() && progress <= 0.24 && !transition) {
      transition = { from: displayed, chapter: 0, started: now };
    }
    if (transition) {
      const { from, chapter, started } = transition;
      const time = Math.min(1, (now - started) / PORTRAIT_GESTURE_MS[chapter]);
      displayed = getPortraitTransitionFrame(from, chapter, time);
      if (time === 1) transition = null;
    } else {
      displayed = getPortraitScrollFrame(progress);
    }

    // Pending down/move samples are intentionally ignored. Only pointerup can disperse the portrait.
    input.drain();
    const age = now - tapStarted;
    try {
      renderer.draw(displayed, pointerX, pointerY, getPointerStrength(age));
    } catch {
      fail();
      return;
    }
    if (!ready) {
      ready = true;
      onReady(true);
    }
    if (transition || age < POINTER_REST_MS) schedule();
  }

  function resize() {
    const { clientWidth, clientHeight } = stage;
    hasSize = clientWidth > 0 && clientHeight > 0;
    if (!hasSize || contextLost || disposed) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nextSize = `${clientWidth}:${clientHeight}:${dpr}`;
    if (nextSize === lastSize) return;
    try {
      renderer.resize(clientWidth, clientHeight, dpr);
      lastSize = nextSize;
      schedule();
    } catch {
      fail();
    }
  }

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
    else stop();
  });
  const size = new ResizeObserver(resize);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else schedule();
  }, { signal: eventSignal });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    contextLost = true;
    ready = false;
    onReady(false);
    stop();
  }, { signal: eventSignal });
  canvas.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    lastSize = "";
    resize();
  }, { signal: eventSignal });
  window.addEventListener("resize", resize, { passive: true, signal: eventSignal });
  signal.addEventListener("abort", dispose, { once: true });
  intersection.observe(stage);
  size.observe(stage);
  resize();

  function fail() {
    if (disposed || signal.aborted) return;
    onReady(false);
    dispose();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    intersection.disconnect();
    size.disconnect();
    stop();
    events.abort();
    signal.removeEventListener("abort", dispose);
    renderer.dispose();
  }

  return {
    setStory(next: number, selected: boolean) {
      if (disposed || signal.aborted) return;
      if (selected && canDraw()) {
        transition = { from: displayed, chapter: getAboutStoryFrame(next).chapter, started: performance.now() };
      } else if (progress !== next && (transition?.chapter !== 0 || next > 0.24)) {
        transition = null;
      }
      progress = next;
      schedule();
    },
    dispose,
  };
}
