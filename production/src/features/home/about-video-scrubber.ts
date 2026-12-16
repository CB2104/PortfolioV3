/** Latest-wins media seeking. The narrative clock remains owned by AboutSection. */
import { aboutVideoTime } from "./about-video-motion";

type Video = Pick<HTMLVideoElement, "currentTime" | "duration" | "readyState" | "seeking" | "addEventListener" | "removeEventListener">;
type FrameClock = { request: (callback: FrameRequestCallback) => number; cancel: (id: number) => void };
const EPSILON = 1 / 120;

export function createAboutVideoScrubber(
  video: Video,
  onReady: (ready: boolean) => void,
  clock: FrameClock = { request: (callback) => requestAnimationFrame(callback), cancel: (id) => cancelAnimationFrame(id) },
) {
  let active = false;
  let disposed = false;
  let failed = false;
  let ready = false;
  let frame: number | null = null;
  let target = 0;
  let requested: number | null = null;

  function cancel() {
    if (frame !== null) clock.cancel(frame);
    frame = null;
  }

  function schedule() {
    if (active && !disposed && !failed && frame === null) frame = clock.request(seek);
  }

  function onError() {
    if (disposed || failed) return;
    failed = true;
    cancel();
    onReady(false);
  }

  function seek() {
    frame = null;
    if (!active || disposed || failed || video.readyState < 1 || video.seeking) return;
    // A shorter replacement video must not seek beyond its last playable frame.
    const time = Number.isFinite(video.duration)
      ? Math.min(target, Math.max(0, video.duration - EPSILON)) : target;
    const settled = Math.abs(video.currentTime - time) <= EPSILON || requested === time;
    // Reveal the first completed requested frame even if the story has advanced
    // in the meantime. Otherwise a continuous scrub can starve the poster swap.
    if (!ready && video.readyState >= 2 && (settled || requested !== null)) {
      ready = true;
      onReady(true);
      schedule();
      return;
    }
    if (settled) return;
    try {
      video.currentTime = time;
      requested = time;
    } catch {
      onError();
    }
  }

  video.addEventListener("loadedmetadata", schedule);
  video.addEventListener("loadeddata", schedule);
  video.addEventListener("canplay", schedule);
  video.addEventListener("seeked", schedule);
  video.addEventListener("error", onError);

  return {
    setProgress(progress: number) {
      target = aboutVideoTime(progress);
      schedule();
    },
    setActive(next: boolean) {
      active = next;
      if (active) schedule();
      else cancel();
    },
    dispose() {
      disposed = true;
      cancel();
      video.removeEventListener("loadedmetadata", schedule);
      video.removeEventListener("loadeddata", schedule);
      video.removeEventListener("canplay", schedule);
      video.removeEventListener("seeked", schedule);
      video.removeEventListener("error", onError);
    },
  };
}
