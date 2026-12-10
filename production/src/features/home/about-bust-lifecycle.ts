import {
  HERO_TAP_MAX_DISTANCE_PX,
  isHeroTouchTap,
} from "../hero-scene/engine/hero-scene-mobile-tap";
import { createParticlePointerInput, type ParticleContact } from "../particles/particle-pointer-input";
import { decodeAboutBust, decodeAboutPhotoTone, type AboutBust } from "./about-bust-asset";
import { ABOUT_BLENDER_GAZES, decodeAboutBustSurface, type AboutBustSurface } from "./about-bust-blender";
import type { AboutBustPreviewMode } from "./about-bust-preview";
import { createAboutBustRenderer } from "./about-bust-renderer";
import { advanceAboutGaze, getAboutGazePose, type AboutGazes } from "./about-story-motion";

export async function loadAboutBustPreview(mode: AboutBustPreviewMode, signal: AbortSignal) {
  let source: AboutBustPreviewMode = mode === "photo-tone" ? "blender" : mode;
  let toneStatus: "missing" | "invalid" | "ready" | undefined;
  let response = await fetch(`/api/about-bust?source=${source}`, { signal });
  if (source === "blender" && response.status === 404) {
    source = "fixture";
    response = await fetch("/api/about-bust?source=fixture", { signal });
  }
  if (!response.ok) throw new Error("About bust preview unavailable");
  const base: unknown = await response.json();
  if (source === "fixture") {
    return { bust: decodeAboutBust(base), source, surface: null, toneStatus: mode === "photo-tone" ? "missing" as const : undefined };
  }
  const [depth, photo] = await Promise.all([
    fetch("/api/about-bust?source=blender-depth", { signal }),
    mode === "photo-tone" ? fetch("/api/about-bust?source=photo-tone", { signal }) : null,
  ]);
  let bust: AboutBust | undefined;
  if (photo?.ok) {
    try {
      bust = decodeAboutPhotoTone(base, await photo.json());
      toneStatus = "ready";
      source = "photo-tone";
    } catch {
      toneStatus = "invalid";
    }
  } else if (photo) {
    toneStatus = photo.status === 404 ? "missing" : "invalid";
  }
  if (!depth.ok || !depth.body) throw new Error("About bust review surface unavailable");
  const decoded = new Response(depth.body.pipeThrough(new DecompressionStream("gzip")));
  return { bust: bust ?? decodeAboutBust(base), source, surface: decodeAboutBustSurface(await decoded.arrayBuffer()), toneStatus };
}

const TAP_HOLD_MS = 300;
const SCATTER_EPSILON = 0.002;

type LifecycleOptions = {
  stage: HTMLDivElement;
  canvas: HTMLCanvasElement;
  bust: AboutBust;
  surface: AboutBustSurface | null;
  screenGrid: boolean;
  progress: number;
  gazes: AboutGazes;
  onReady: (ready: boolean) => void;
};

export function createAboutBustLifecycle({ stage, canvas, bust, surface, screenGrid, progress, gazes, onReady }: LifecycleOptions) {
  const renderer = createAboutBustRenderer(canvas, bust, surface, screenGrid);
  const events = new AbortController();
  const { signal } = events;
  let visible = false;
  let hasSize = false;
  let contextLost = false;
  let ready = false;
  let frame = 0;
  let previousTime = 0;
  let target = getAboutGazePose(progress, surface ? ABOUT_BLENDER_GAZES : gazes);
  let displayed = target;
  let hover = false;
  let tapUntil = -Infinity;
  let touchStart: { id: number; x: number; y: number } | null = null;
  let pointerX = 0;
  let pointerY = 0;
  let scatter = 0;

  function canDraw() {
    return !signal.aborted && visible && hasSize && !document.hidden && !contextLost;
  }

  function schedule() {
    if (canDraw() && !frame) frame = requestAnimationFrame(draw);
  }

  function clearInteraction() {
    hover = false;
    tapUntil = -Infinity;
    touchStart = null;
  }

  function setPointer(contact: ParticleContact) {
    const rect = stage.getBoundingClientRect();
    if (contact.x < rect.left || contact.x >= rect.right ||
        contact.y < rect.top || contact.y >= rect.bottom) return false;

    pointerX = 2 * (contact.x - rect.left) / rect.width - 1;
    pointerY = 1 - 2 * (contact.y - rect.top) / rect.height;
    return true;
  }

  const input = createParticlePointerInput({
    stage, signal, canInteract: () => !screenGrid && canDraw(), schedule,
    onHoverEnd: clearInteraction,
    onSingleTap(start, end) {
      if (touchStart?.id === start.pointerId && isHeroTouchTap(start, end) && setPointer(end)) {
        hover = false;
        tapUntil = end.timestamp + TAP_HOLD_MS;
      }
      touchStart = null;
    },
  });

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    clearInteraction();
    input.clear();
  }

  function draw(now: number) {
    frame = 0;
    if (!canDraw()) return;
    const elapsed = previousTime ? Math.min(now - previousTime, 42) : 16;
    previousTime = now;
    displayed = advanceAboutGaze(displayed, target, elapsed);

    for (const contact of input.drain()) {
      if (contact.pointerType === "mouse" && displayed === target) hover = setPointer(contact);
    }
    const scatterTarget = hover || now < tapUntil ? 1 : 0;
    scatter += (scatterTarget - scatter) * (1 - Math.exp(-elapsed / (scatterTarget ? 52 : 103)));
    if (Math.abs(scatterTarget - scatter) < SCATTER_EPSILON) scatter = scatterTarget;

    try {
      renderer.draw(displayed, pointerX, pointerY, scatter);
    } catch {
      onReady(false);
      dispose();
      return;
    }
    if (!ready) {
      ready = true;
      onReady(true);
    }

    if (displayed !== target || scatter !== scatterTarget || now < tapUntil) schedule();
    else previousTime = 0;
  }

  function resize() {
    const { clientWidth, clientHeight } = stage;
    hasSize = clientWidth > 0 && clientHeight > 0;
    if (!hasSize || contextLost || signal.aborted) return;
    try {
      renderer.resize(clientWidth, clientHeight, window.devicePixelRatio);
      schedule();
    } catch {
      onReady(false);
      dispose();
    }
  }

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
    else stop();
  });
  const size = new ResizeObserver(resize);
  const passive = { passive: true, signal };

  stage.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" && event.isPrimary && canDraw()) {
      touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  }, { ...passive, capture: true });
  window.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" && !event.isPrimary) touchStart = null;
  }, { ...passive, capture: true });
  stage.addEventListener("pointermove", (event) => {
    if (touchStart?.id === event.pointerId &&
        Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y) > HERO_TAP_MAX_DISTANCE_PX) {
      touchStart = null;
    }
  }, passive);
  stage.addEventListener("pointercancel", (event) => {
    if (event.pointerType === "touch") touchStart = null;
  }, passive);
  window.addEventListener("resize", resize, passive);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else schedule();
  }, { signal });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    contextLost = true;
    ready = false;
    stop();
    onReady(false);
  }, { signal });
  canvas.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    resize();
  }, { signal });

  function dispose() {
    if (signal.aborted) return;
    stop();
    events.abort();
    intersection.disconnect();
    size.disconnect();
    renderer.dispose();
  }

  size.observe(stage);
  intersection.observe(stage);
  resize();

  return {
    setStory(nextProgress: number, nextGazes: AboutGazes) {
      if (signal.aborted) return;
      const pose = getAboutGazePose(nextProgress, surface ? ABOUT_BLENDER_GAZES : nextGazes);
      if (pose.yaw === target.yaw && pose.pitch === target.pitch && pose.roll === target.roll) return;
      target = pose;
      clearInteraction();
      schedule();
    },
    dispose,
  };
}
