export const DESTINATION_DWELL_MS = 420;
const LOAD_TIMEOUT_MS = 5000;
const MAX_PLAYBACK_MS = 3500;
const DESKTOP_POINTER = "(min-width: 801px) and (min-height: 501px) and (hover: hover) and (pointer: fine)";

export function getDestinationPreviewKey(href: string) {
  switch (href) {
    case "/": return "home-en";
    case "/es": return "home-es";
    case "/projects": return "projects-en";
    case "/es/projects": return "projects-es";
    default: return undefined;
  }
}

/** A single attempt per selection. No source assigned until dwell and policy checks pass. */
export function startDestinationPreview(video: HTMLVideoElement, surface: HTMLElement, src: string) {
  const media = window.matchMedia(DESKTOP_POINTER);
  let disposed = false;
  let stopped = false;
  let dwell: number | undefined;
  let timeout: number | undefined;
  let frame: number | undefined;
  let observer: IntersectionObserver | undefined;
  function canPlay() {
    return !disposed && !stopped && !document.hidden && media.matches && surface.isConnected;
  }
  function clearTimers() {
    if (dwell !== undefined) window.clearTimeout(dwell);
    if (timeout !== undefined) window.clearTimeout(timeout);
    if (frame !== undefined) video.cancelVideoFrameCallback?.(frame);
    dwell = timeout = frame = undefined;
  }
  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimers();
    observer?.disconnect();
    observer = undefined;
    surface.removeAttribute("data-playing");
    video.pause();
    if (video.hasAttribute("src")) {
      video.removeAttribute("src");
      video.load();
    }
  }
  function present() {
    if (!canPlay() || video.paused || video.readyState < 2) { stop(); return; }
    if (timeout !== undefined) window.clearTimeout(timeout);
    surface.setAttribute("data-playing", "true");
    timeout = window.setTimeout(stop, MAX_PLAYBACK_MS);
  }
  function onPlaying() {
    if (!canPlay()) { stop(); return; }
    if (surface.hasAttribute("data-playing") || frame !== undefined) return;
    if (typeof video.requestVideoFrameCallback === "function") {
      frame = video.requestVideoFrameCallback(() => { frame = undefined; present(); });
    } else { present(); }
  }
  function onVisibility() { if (document.hidden) stop(); }
  function onMediaChange() { if (!media.matches) stop(); }
  video.addEventListener("playing", onPlaying);
  video.addEventListener("ended", stop);
  video.addEventListener("error", stop);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", stop);
  media.addEventListener("change", onMediaChange);
  dwell = window.setTimeout(() => {
    dwell = undefined;
    if (!canPlay()) { stop(); return; }
    if (typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => !entry.isIntersecting)) stop();
      });
      observer.observe(surface);
    }
    video.muted = true;
    video.src = src;
    timeout = window.setTimeout(stop, LOAD_TIMEOUT_MS);
    try { void video.play().catch(stop); } catch { stop(); }
  }, DESTINATION_DWELL_MS);
  return () => {
    disposed = true;
    stop();
    video.removeEventListener("playing", onPlaying);
    video.removeEventListener("ended", stop);
    video.removeEventListener("error", stop);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", stop);
    media.removeEventListener("change", onMediaChange);
  };
}
