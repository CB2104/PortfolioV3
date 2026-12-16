import type { PreviewCoordinator, PreviewIntent } from "./preview-coordinator";

export type PreviewState = "idle" | "waiting" | "loading" | "playing" | "error";
export const PREVIEW_DWELL_MS = 220;
const FRAME_TIMEOUT_MS = 10_000;
const VISIBLE_RATIO = 0.1;

type Options = {
  card: HTMLElement;
  media: HTMLElement;
  video: HTMLVideoElement;
  src: string;
  coordinator: PreviewCoordinator;
  reducedMotion: boolean;
  onState: (state: PreviewState) => void;
};

function isVisible(element: HTMLElement) {
  const { top, bottom, left, right, width, height } = element.getBoundingClientRect();
  const visibleWidth = Math.max(0, Math.min(right, window.innerWidth) - Math.max(left, 0));
  const visibleHeight = Math.max(0, Math.min(bottom, window.innerHeight) - Math.max(top, 0));
  return width > 0 && height > 0 && visibleWidth * visibleHeight / (width * height) >= VISIBLE_RATIO;
}

/** DOM playback lifecycle. No network request before a valid start. */
export function createPreviewPlayback({ card, media, video, src, coordinator, reducedMotion, onState }: Options) {
  let state: PreviewState = "idle";
  let intent: PreviewIntent | undefined;
  let disposed = false;
  let attempt = 0;
  let dwell: number | undefined;
  let watchdog: number | undefined;
  let frame: number | undefined;
  let videoFrame: number | undefined;
  let hoverBlocked = false;
  const input = window.matchMedia("(hover: hover) and (pointer: fine)");

  function publish(next: PreviewState) {
    state = next;
    if (!disposed) onState(next);
  }

  function clearCallbacks() {
    if (dwell !== undefined) window.clearTimeout(dwell);
    if (watchdog !== undefined) window.clearTimeout(watchdog);
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    if (videoFrame !== undefined) video.cancelVideoFrameCallback?.(videoFrame);
    dwell = watchdog = frame = videoFrame = undefined;
  }

  function stop(next: "idle" | "error" = "idle") {
    ++attempt;
    clearCallbacks();
    coordinator.release(stop);
    intent = undefined;
    video.pause();
    if (video.hasAttribute("src")) {
      video.removeAttribute("src");
      video.load();
    }
    publish(next);
  }

  function fail() {
    hoverBlocked = true;
    stop("error");
  }

  function canPlay() {
    return !disposed && !document.hidden && media.isConnected && isVisible(media);
  }

  function start(mode: PreviewIntent) {
    if (!canPlay() || (mode === "hover" && (reducedMotion || !input.matches || hoverBlocked))) {
      if (state === "waiting") stop();
      return;
    }
    if (!coordinator.claim(stop, mode)) { if (state === "waiting") stop(); return; }
    clearCallbacks();
    const token = ++attempt;
    intent = mode;
    publish("loading");
    video.muted = true;
    video.src = src;
    const current = () => !disposed && token === attempt;
    const present = () => {
      if (!current() || state !== "loading") return;
      if (!canPlay()) { stop(); return; }
      if (video.paused || video.readyState < 2) { frame = window.requestAnimationFrame(present); return; }
      clearCallbacks();
      publish("playing");
    };
    watchdog = window.setTimeout(() => { if (current() && state === "loading") fail(); }, FRAME_TIMEOUT_MS);
    try {
      void video.play().then(() => {
        if (!current()) return;
        if (typeof video.requestVideoFrameCallback === "function") {
          videoFrame = video.requestVideoFrameCallback(() => { videoFrame = undefined; present(); });
        } else {
          frame = window.requestAnimationFrame(present);
        }
      }).catch(() => { if (current()) fail(); });
    } catch { if (current()) fail(); }
  }

  function waitForReveal() {
    dwell = undefined;
    if (state !== "waiting" || intent !== "hover" || !canPlay() || !input.matches) { if (state === "waiting") stop(); return; }
    const shutter = media.closest<HTMLElement>("[data-archive-media]");
    const animating = [card, shutter].some((element) => element?.getAnimations?.().some((animation) => animation.playState === "running" || animation.pending));
    // The explicit Play button does not wait: preserve user activation.
    if (animating) { dwell = window.setTimeout(waitForReveal, 50); return; }
    start("hover");
  }

  function onEnter(event: PointerEvent) {
    if (event.pointerType !== "mouse" || !input.matches || reducedMotion || hoverBlocked || state !== "idle" || document.hidden) return;
    intent = "hover";
    publish("waiting");
    dwell = window.setTimeout(waitForReveal, PREVIEW_DWELL_MS);
  }
  function onLeave(event: PointerEvent) { if (event.pointerType === "mouse" && intent === "hover") stop(); }
  function onError() { if ((state === "loading" || state === "playing") && video.error) fail(); }
  function onEnded() { if (state === "loading" || state === "playing") stop(); }
  function onVisibility() { if (document.hidden) stop(); }
  function onPageHide() { stop(); }
  function onInputChange() { if (intent === "hover" && !input.matches) stop(); }
  function checkVisibility() { if (intent && !canPlay()) stop(); }
  const observer = typeof IntersectionObserver === "function" ? new IntersectionObserver(checkVisibility, { threshold: [0, VISIBLE_RATIO] }) : undefined;
  observer?.observe(media);
  // Geometry is rechecked before starting, even if an IO notification is stale.
  if (!observer) { window.addEventListener("scroll", checkVisibility, true); window.addEventListener("resize", checkVisibility); }
  card.addEventListener("pointerenter", onEnter);
  card.addEventListener("pointerleave", onLeave);
  video.addEventListener("error", onError);
  video.addEventListener("ended", onEnded);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", onPageHide);
  input.addEventListener("change", onInputChange);

  return {
    toggle() {
      if (disposed) return;
      if (state === "loading" || state === "playing") { stop(); return; }
      if (state === "waiting") stop();
      hoverBlocked = false;
      start("manual");
    },
    stop: () => stop(),
    dispose() {
      if (disposed) return;
      disposed = true;
      observer?.disconnect();
      if (!observer) { window.removeEventListener("scroll", checkVisibility, true); window.removeEventListener("resize", checkVisibility); }
      card.removeEventListener("pointerenter", onEnter);
      card.removeEventListener("pointerleave", onLeave);
      video.removeEventListener("error", onError);
      video.removeEventListener("ended", onEnded);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      input.removeEventListener("change", onInputChange);
      stop();
    },
  };
}
