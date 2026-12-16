import gsap from "gsap";
import { createTransitionField, DEFAULT_PALETTE, TRANSITION_CONFIG, type TransitionPalette, type TransitionPhase, type TransitionVariant } from "./transition-visual";
import { normalizePath } from "./transition-policy";

type Phase = "idle" | "covering" | "navigating" | "revealing";
type Navigation = { origin: string; navigate: () => void };
const WATCHDOG_MS = 4000;

function readPalette(): TransitionPalette {
  const css = getComputedStyle(document.documentElement);
  const value = (key: keyof TransitionPalette) => css.getPropertyValue(`--entrance-${key}`).trim() || DEFAULT_PALETTE[key];
  return { black: value("black"), carbon: value("carbon"), graphite: value("graphite"),
    gray: value("gray"), silver: value("silver"), white: value("white") };
}

/** One canvas, one clock, one pending navigation. No global interception of clicks. */
export function createPageTransitionController(canvas: HTMLCanvasElement, variant: TransitionVariant) {
  let phase: Phase = "idle";
  let pending: Navigation | null = null;
  let tween: gsap.core.Tween | null = null;
  let watchdog: number | null = null;
  let disposed = false;
  let context: CanvasRenderingContext2D | null = null;
  let palette = DEFAULT_PALETTE;
  let rows = 1;
  let columns = 1;
  let field: ReturnType<typeof createTransitionField> | null = null;
  const config = TRANSITION_CONFIG[variant];

  function clearWatchdog() {
    if (watchdog !== null) window.clearTimeout(watchdog);
    watchdog = null;
  }
  function reset() {
    clearWatchdog();
    tween?.kill();
    tween = null;
    phase = "idle";
    pending = null;
    canvas.hidden = true;
    field = null;
    context?.clearRect(0, 0, canvas.width, canvas.height);
  }
  function prepare() {
    canvas.hidden = false;
    const { width, height } = canvas.getBoundingClientRect();
    if (width <= 0 || height <= 0) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5, 2560 / Math.max(width, height));
    canvas.width = Math.max(1, Math.ceil(width * dpr));
    canvas.height = Math.max(1, Math.ceil(height * dpr));
    context = canvas.getContext("2d", { alpha: true });
    if (!context) return false;
    palette = readPalette();
    const tile = width > 800 ? config.desktop : config.mobile;
    // Bound work on 4K/ultrawide screens without changing the visual sequence.
    const effectiveTile = Math.max(tile, Math.sqrt(width * height / 6000));
    columns = Math.max(1, Math.ceil(width / effectiveTile));
    rows = Math.max(1, Math.ceil(height / effectiveTile));
    field = createTransitionField(variant, rows, columns, palette);
    return true;
  }
  function draw(mode: TransitionPhase, progress: number) {
    if (!context || !field) return;
    const { width, height } = canvas;
    context.clearRect(0, 0, width, height);
    if ((mode === "cover" && progress >= 1) || (mode === "reveal" && progress <= 0)) {
      context.fillStyle = palette.black;
      context.fillRect(0, 0, width, height);
      return;
    }
    if ((mode === "cover" && progress <= 0) || (mode === "reveal" && progress >= 1)) return;
    for (let r = 0; r < rows; r++) {
      const y = Math.floor(r * height / rows);
      const h = Math.floor((r + 1) * height / rows) - y;
      for (let c = 0; c < columns; c++) {
        const color = field.sample(mode, progress, r, c);
        if (color === null) continue;
        const x = Math.floor(c * width / columns);
        const w = Math.floor((c + 1) * width / columns) - x;
        context.fillStyle = color;
        context.fillRect(x, y, w, h);
      }
    }
  }
  function finishEarly() {
    // If navigation has not been issued, preserve the user's original click.
    const navigate = phase === "covering" ? pending?.navigate : undefined;
    reset();
    navigate?.();
  }
  function animate(mode: TransitionPhase, duration: number, complete: () => void) {
    tween?.kill();
    const clock = { progress: 0 };
    draw(mode, 0);
    tween = gsap.to(clock, {
      progress: 1, duration: duration / 1000, ease: "none",
      onUpdate: () => draw(mode, clock.progress),
      onComplete: complete,
    });
  }
  function armWatchdog() {
    clearWatchdog();
    watchdog = window.setTimeout(finishEarly, WATCHDOG_MS);
  }
  function start(request: Navigation): boolean {
    if (disposed) return false;
    if (phase !== "idle") return true; // first eligible click wins
    try {
      if (!prepare()) { reset(); return false; }
      pending = request;
      phase = "covering";
      armWatchdog();
      animate("cover", config.cover, () => {
        if (phase !== "covering" || !pending) return;
        draw("cover", 1);
        phase = "navigating";
        armWatchdog();
        try { pending.navigate(); }
        catch (error) { reset(); console.error("[page-transition] Navigation failed", error); }
      });
      return true;
    } catch (error) {
      reset();
      console.error("[page-transition] Initialization failed", error);
      return false; // Next Link handles the click normally.
    }
  }
  function commit(path: string) {
    if (!pending || normalizePath(path) === normalizePath(pending.origin)) return;
    if (phase === "covering") { reset(); return; } // an unrelated navigation superseded the request
    if (phase !== "navigating") return;
    phase = "revealing";
    armWatchdog();
    try { animate("reveal", config.reveal, reset); }
    catch (error) { reset(); console.error("[page-transition] Reveal failed", error); }
  }
  return {
    start, commit, cancel: reset, finishEarly,
    dispose() { disposed = true; reset(); },
  };
}
