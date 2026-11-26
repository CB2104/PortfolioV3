export type KineticRevealFrame = Readonly<{ from: number; to: number; progress: number }>;

const BLINK_CYCLE_MS = 400;
export type KineticRevealTiming = Readonly<{
  minMs: number;
  maxMs: number;
  perGlyphMs: number;
  blinkCycles: number;
}>;

const DEFAULT_TIMING: KineticRevealTiming = {
  minMs: 550, maxMs: 850, perGlyphMs: 24, blinkCycles: 2,
};
export const EDITORIAL_REVEAL_TIMING: KineticRevealTiming = {
  minMs: 450, maxMs: 650, perGlyphMs: 24, blinkCycles: 1,
};
export const MENU_REVEAL_TIMING: KineticRevealTiming = {
  minMs: 260, maxMs: 450, perGlyphMs: 22, blinkCycles: 1,
};

export function getRevealDuration(count: number, timing = DEFAULT_TIMING): number {
  return Math.max(timing.minMs, Math.min(timing.maxMs, count * timing.perGlyphMs));
}

export function getRevealFrame(elapsed: number, count: number, timing = DEFAULT_TIMING) {
  const duration = getRevealDuration(count, timing);
  const blinkTotalMs = timing.blinkCycles * BLINK_CYCLE_MS;
  const time = Math.max(0, elapsed);
  const blinkElapsed = time - duration;

  return {
    revealed: Math.min(count, Math.floor((time / duration) * count)),
    caretVisible:
      blinkElapsed < 0 ||
      (blinkElapsed < blinkTotalMs &&
        blinkElapsed % BLINK_CYCLE_MS < BLINK_CYCLE_MS / 2),
    done: blinkElapsed >= blinkTotalMs,
  };
}

// Use the existing morph progress, so deleting pauses with scene playback.
const DELETE_END_PROGRESS = 0.5;

export function getDeleteCount(progress: number, count: number): number {
  const fraction = Math.max(0, Math.min(1, progress / DELETE_END_PROGRESS));
  return count - Math.floor(fraction * count);
}

type Glyph = Readonly<{
  x: number;
  y: number;
  width: number;
  height: number;
}>;

/**
 * Measure the original text without changing its layout or accessible name.
 * This portfolio uses left-to-right English and Spanish titles.
 */
function measureGlyphs(title: HTMLElement, text: Text, heading: HTMLElement): Glyph[] {
  const bounds = heading.getBoundingClientRect();
  const computed = getComputedStyle(title);
  const fontSize = Number.parseFloat(computed.fontSize);
  const lineHeight = Number.parseFloat(computed.lineHeight) || fontSize;
  const range = document.createRange();
  const glyphs: Glyph[] = [];
  let offset = 0;

  // Grapheme boundaries handle accented and combining characters.
  const segments = typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text.data),
        ({ segment }) => segment)
    : Array.from(text.data);

  for (const segment of segments) {
    const end = offset + segment.length;
    range.setStart(text, offset);
    range.setEnd(text, end);
    offset = end;
    if (!segment.trim()) continue;

    const rect = Array.from(range.getClientRects()).find(
      (item) => item.width > 0 && item.height > 0,
    );
    if (!rect) continue;

    const height = Math.min(rect.height, lineHeight);
    glyphs.push({
      x: rect.left - bounds.left,
      y: rect.top - bounds.top + (rect.height - height) / 2,
      width: Math.max(1, rect.width),
      height,
    });
  }

  return glyphs;
}

/**
 * Presentation-only controller. It consumes the existing copy events; it
 * never advances the scene or changes its playback state.
 */
export function createKineticReveal(
  heading: HTMLElement | null,
  reducedMotion: boolean,
  options: Readonly<{ measureUntransformed?: boolean; timing?: KineticRevealTiming }> = {},
) {
  const noop: { onFrame: (frame: KineticRevealFrame) => void; disable: () => void; dispose: () => void } = {
    onFrame: () => {},
    disable: () => {},
    dispose: () => {},
  };
  if (
    reducedMotion ||
    typeof CSS === "undefined" ||
    !CSS.supports("clip-path", "polygon(0 0, 100% 0, 100% 100%, 0 100%)")
  ) return noop;

  const caret = heading?.querySelector<HTMLElement>("[data-kinetic-caret]");
  if (!heading || !caret) return noop;

  const titles = Array.from(heading.querySelectorAll<HTMLElement>("[data-kinetic-item]"));
  let enabled = true;
  let animationFrame = 0;
  let lastSettled: number | null = null;
  let pending: number | null = null;

  type PreparedTitle = {
    title: HTMLElement;
    glyphs: Glyph[];
    clips: string[];
    finalCaret: Glyph;
  };
  let deletion: { layout: PreparedTitle; initialCount: number; previousCount: number } | null = null;
  let revealing: { scene: number; count: number } | null = null;
  let outgoing: number | null = null;

  function clearVisuals() {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    deletion = null;
    revealing = null;
    for (const title of titles) {
      title.removeAttribute("data-ovr-concealed");
      title.style.removeProperty("clip-path");
      title.style.removeProperty("opacity");
    }
    caret!.hidden = true;
  }

  function findTitle(scene: number) {
    return titles.find((title) => title.dataset.kineticItem === String(scene));
  }

  function prepare(scene: number): PreparedTitle | undefined {
    if (!options.measureUntransformed) return prepareLayout(scene);
    // A rotated rail still lays out its text horizontally. Measure in its
    // local coordinate system; restore the transform before the browser paints.
    const transform = heading!.style.getPropertyValue("transform");
    const priority = heading!.style.getPropertyPriority("transform");
    heading!.style.setProperty("transform", "none", "important");
    try {
      return prepareLayout(scene);
    } finally {
      if (transform) heading!.style.setProperty("transform", transform, priority);
      else heading!.style.removeProperty("transform");
    }
  }

  function prepareLayout(scene: number): PreparedTitle | undefined {
    const title = findTitle(scene);
    // Do not wait for fonts or hide the title when reliable measurement fails.
    if (!title || document.hidden || document.fonts.status !== "loaded") return;

    if (options.measureUntransformed && title.scrollWidth > title.clientWidth + 1) return;

    const text = title.firstChild;
    if (!(text instanceof Text) || title.childNodes.length !== 1) return;

    const glyphs = measureGlyphs(title, text, heading!);
    if (glyphs.length === 0) return;
    const last = glyphs[glyphs.length - 1];
    const finalWidth = last.width;
    const finalCaret = {
      ...last,
      x: Math.max(0, Math.min(last.x + last.width, heading!.clientWidth - finalWidth)),
    };

    // Clip the original opaque text, not a highlight painted over transparent
    // characters. Each new caret position also determines the visible prefix.
    // Coordinates are measured once from the actual wrapped text.
    const titleBounds = title.getBoundingClientRect();
    const headingBounds = heading!.getBoundingClientRect();
    const originX = titleBounds.left - headingBounds.left;
    const originY = titleBounds.top - headingBounds.top;
    const padding = Math.max(8, last.height);
    const rows: Glyph[] = [];
    for (const glyph of glyphs) {
      const previous = rows[rows.length - 1];
      if (!previous || Math.abs(glyph.y - previous.y) > 1) rows.push(glyph);
    }
    const clips = glyphs.map((glyph, index) => {
      if (index === 0) return "inset(0 100% 0 0)";
      const row = rows.findIndex((first) => Math.abs(first.y - glyph.y) <= 1);
      const center = (item: Glyph) => item.y + item.height / 2 - originY;
      const top = row === 0 ? -padding : (center(rows[row - 1]) + center(rows[row])) / 2;
      const bottom = row === rows.length - 1
        ? titleBounds.height + padding
        : (center(rows[row]) + center(rows[row + 1])) / 2;
      const left = -padding;
      const right = titleBounds.width + padding;
      const edge = glyph.x - originX;
      return `polygon(${left}px ${-padding}px, ${right}px ${-padding}px, ${right}px ${top}px, ${edge}px ${top}px, ${edge}px ${bottom}px, ${left}px ${bottom}px)`;
    });
    return { title, glyphs, clips, finalCaret };
  }

  function placeCaret(glyph: Glyph) {
    caret!.style.transform = `translate(${glyph.x}px, ${glyph.y}px)`;
    caret!.style.width = `${glyph.width}px`;
    caret!.style.height = `${glyph.height}px`;
  }

  function conceal(title: HTMLElement | undefined) {
    if (!title) return;
    title.setAttribute("data-ovr-concealed", "");
    title.style.clipPath = "inset(0 100% 0 0)";
  }

  function applyPrefix(layout: PreparedTitle, count: number) {
    const { title, glyphs, clips, finalCaret } = layout;
    if (count >= glyphs.length) {
      title.removeAttribute("data-ovr-concealed");
      title.style.removeProperty("clip-path");
      placeCaret(finalCaret);
    } else {
      title.setAttribute("data-ovr-concealed", "");
      title.style.clipPath = clips[count];
      placeCaret(glyphs[count]);
    }
  }

  function start(scene: number) {
    clearVisuals();
    const prepared = prepare(scene);
    if (!prepared) return;
    const layout: PreparedTitle = prepared;
    const { glyphs } = layout;
    revealing = { scene, count: 0 };
    applyPrefix(layout, 0);
    caret!.hidden = false;
    const startTime = performance.now();
    let previousCount = 0;

    function tick(now: number) {
      animationFrame = 0;
      if (!enabled || document.hidden) {
        clearVisuals();
        return;
      }

      const frame = getRevealFrame(now - startTime, glyphs.length, options.timing);
      if (frame.revealed !== previousCount) {
        previousCount = frame.revealed;
        if (revealing) revealing.count = frame.revealed;
        applyPrefix(layout, frame.revealed);
      }

      if (caret!.hidden === frame.caretVisible) caret!.hidden = !frame.caretVisible;
      if (frame.done) {
        clearVisuals();
        return;
      }
      animationFrame = requestAnimationFrame(tick);
    }

    animationFrame = requestAnimationFrame(tick);
  }

  function onFrame({ from, to, progress }: KineticRevealFrame) {
    if (!enabled) return;
    if (from !== to) {
      try {
        if (pending !== to || outgoing !== from) {
          // A manual step can interrupt the reveal: delete only the visible prefix.
          const visibleCount = revealing?.scene === from ? revealing.count : null;
          clearVisuals();
          pending = to;
          outgoing = from;
          if (!document.hidden) {
            const layout = prepare(from);
            if (layout) {
              conceal(findTitle(to));
              const initialCount = Math.min(visibleCount ?? layout.glyphs.length, layout.glyphs.length);
              // Override only the outgoing headline's crossfade, not the descriptions.
              layout.title.style.opacity = "1";
              deletion = { layout, initialCount, previousCount: -1 };
            }
          }
        }
        if (deletion) {
          const count = getDeleteCount(progress, deletion.initialCount);
          if (count !== deletion.previousCount) {
            deletion.previousCount = count;
            applyPrefix(deletion.layout, count);
            caret!.hidden = count === 0;
          }
        }
      } catch {
        disable();
      }
      return;
    }

    if (pending === null && lastSettled === to) return;
    pending = null;
    outgoing = null;
    lastSettled = to;
    try {
      start(to);
    } catch {
      // The semantic headline must remain available if decoration fails.
      disable();
    }
  }

  // Stored glyph rectangles cannot be reused after reflow. Finish the
  // deletion visually, or finish the reveal, rather than moving a stale caret.
  const onLayoutChange = () => {
    if (pending !== null) {
      clearVisuals();
      if (outgoing !== null) conceal(findTitle(outgoing));
      conceal(findTitle(pending));
    } else if (animationFrame) clearVisuals();
  };
  const onVisibilityChange = () => {
    if (document.hidden) {
      // Preserve the transition identity, but never leave a running caret.
      onLayoutChange();
    }
  };
  window.addEventListener("resize", onLayoutChange);
  document.fonts.addEventListener("loadingdone", onLayoutChange);
  document.addEventListener("visibilitychange", onVisibilityChange);

  function disable() {
    enabled = false;
    pending = null;
    outgoing = null;
    clearVisuals();
  }

  function dispose() {
    disable();
    window.removeEventListener("resize", onLayoutChange);
    document.fonts.removeEventListener("loadingdone", onLayoutChange);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  }

  return { onFrame, disable, dispose };
}
