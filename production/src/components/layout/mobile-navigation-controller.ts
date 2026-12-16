import { advanceMobileProgress, mobileFooterProgress, mobileGlyphCount, mobilePanelProgress, mobileRowProgress } from "./mobile-navigation-motion";

type Row = {
  element: HTMLElement;
  ink: HTMLElement;
  caret: HTMLElement;
  // One boundary per visible grapheme, measured in the text plane.
  edges: number[];
  width: number;
  caretWidth: number;
};

function measureRow(element: HTMLElement): Row | null {
  const ink = element.querySelector<HTMLElement>("[data-menu-ink]");
  const caret = element.querySelector<HTMLElement>("[data-menu-caret]");
  if (!ink || !caret) return null;
  const row: Row = { element, ink, caret, edges: [], width: 0, caretWidth: 0 };
  const text = ink.firstChild;
  if (!(text instanceof Text) || ink.childNodes.length !== 1 ||
      typeof CSS === "undefined" || !CSS.supports("clip-path", "inset(0 0 0 0)") || document.fonts.status !== "loaded") return row;
  const bounds = ink.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(ink);
  // At high zoom or with wrapping translations, fall back to a readable fade.
  if (range.getClientRects().length !== 1 || bounds.width <= 0) return row;
  const parts = typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text.data), ({ segment }) => segment)
    : Array.from(text.data);
  let offset = 0;
  const edges = [0];
  for (const part of parts) {
    offset += part.length;
    range.setStart(text, 0);
    range.setEnd(text, offset);
    edges.push(Math.max(0, Math.min(bounds.width, range.getBoundingClientRect().right - bounds.left)));
  }
  row.edges = edges;
  row.width = bounds.width;
  row.caretWidth = Math.max(3, Math.min(10, bounds.height * 0.24));
  return row;
}

function paintRow(row: Row, progress: number) {
  const { element, ink, caret, edges, width, caretWidth } = row;
  element.style.setProperty("--row-progress", String(progress));
  if (edges.length < 2) {
    ink.style.opacity = String(progress);
    caret.hidden = true;
    return;
  }
  if (progress >= 1) {
    ink.style.removeProperty("clip-path");
    caret.hidden = true;
    return;
  }
  const count = mobileGlyphCount(progress, edges.length - 1);
  const edge = edges[count];
  ink.style.clipPath = `inset(0 ${Math.max(0, width - edge)}px 0 0)`;
  caret.hidden = progress <= 0;
  caret.style.transform = `translateX(${Math.min(edge, Math.max(0, width - caretWidth))}px)`;
  caret.style.width = `${caretWidth}px`;
}

/** Presentation/lifecycle only: native dialog owns modality and focus. */
export type MobileMenuPhase = "closed" | "opening" | "open" | "closing";

export function createMobileNavigationController(dialog: HTMLDialogElement, onPhaseChange: (phase: MobileMenuPhase) => void) {
  let progress = 0;
  let target: 0 | 1 = 0;
  let frame = 0;
  let lastTime: number | null = null;
  let measuredWidth = 0;
  let reduced = false;
  let rows: Row[] = [];
  let unlock: (() => void) | undefined;

  function setPhase(phase: MobileMenuPhase) {
    dialog.dataset.phase = phase;
    onPhaseChange(phase);
  }
  function cancelFrame() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }
  function paint() {
    dialog.style.setProperty("--panel-progress", String(mobilePanelProgress(progress)));
    dialog.style.setProperty("--footer-progress", String(mobileFooterProgress(progress)));
    rows.forEach((row, index) => paintRow(row, mobileRowProgress(progress, index, rows.length)));
  }
  function restoreScroll() {
    unlock?.();
    unlock = undefined;
  }
  function lockScroll() {
    if (unlock) return;
    const body = document.body;
    const root = document.documentElement;
    const old = [body, root].flatMap((element) => ["overflow-x", "overflow-y"].map((property) => ({
      element, property, value: element.style.getPropertyValue(property), priority: element.style.getPropertyPriority(property),
    })));
    for (const { element, property } of old) element.style.setProperty(property, "hidden");
    unlock = () => old.forEach(({ element, property, value, priority }) => {
      if (element.style.getPropertyValue(property) !== "hidden") return;
      if (value) element.style.setProperty(property, value, priority);
      else element.style.removeProperty(property);
    });
  }
  function resetRows() {
    for (const { element, ink, caret } of rows) {
      element.style.removeProperty("--row-progress");
      ink.style.removeProperty("clip-path");
      ink.style.removeProperty("opacity");
      caret.hidden = true;
      caret.style.removeProperty("transform");
      caret.style.removeProperty("width");
    }
    rows = [];
  }
  function settled() {
    cancelFrame();
    progress = target;
    paint();
    if (target === 0) {
      restoreScroll();
      if (dialog.open) dialog.close();
      resetRows();
      setPhase("closed");
    } else {
      // Final text is fully legible, including fallback rows.
      setPhase("open");
      resetRows();
    }
  }
  function tick(now: number) {
    frame = 0;
    if (!dialog.open) { nativeClosed(); return; }
    // Establish the initial frame even after a slow native modal/layout pass.
    const elapsed = lastTime === null ? 0 : Math.min(64, Math.max(0, now - lastTime));
    progress = advanceMobileProgress(progress, target, elapsed);
    lastTime = now;
    if (progress === target) { settled(); return; }
    paint();
    frame = requestAnimationFrame(tick);
  }
  function measure() {
    measuredWidth = dialog.clientWidth;
    rows = Array.from(dialog.querySelectorAll<HTMLElement>("[data-menu-row]"))
      .map(measureRow).filter((row): row is Row => row !== null);
  }
  function animate(next: 0 | 1, immediate = false) {
    cancelFrame();
    target = next;
    setPhase(next ? "opening" : "closing");
    if (immediate || reduced || document.hidden || progress === target) { settled(); return; }
    paint();
    lastTime = null;
    frame = requestAnimationFrame(tick);
  }
  function open() {
    if (!dialog.open) {
      progress = 0;
      // Prevent a flash and establish a measurable layout before painting.
      dialog.style.setProperty("--panel-progress", "0");
      dialog.style.setProperty("--footer-progress", "0");
      dialog.dataset.phase = "opening";
      lockScroll();
      try { dialog.showModal(); } catch (error) { restoreScroll(); setPhase("closed"); throw error; }
      dialog.scrollLeft = 0;
      dialog.scrollTop = 0;
      const panel = dialog.querySelector<HTMLElement>("[data-menu-panel]");
      if (panel) panel.scrollTop = 0;
      measure();
    } else if (target === 1) return;
    animate(1);
  }
  function close(immediate = false) {
    if (!dialog.open) return;
    if (!immediate && target === 0) return;
    if (rows.length === 0) measure();
    animate(0, immediate);
  }
  function nativeClosed() {
    if (dialog.open) return; // Ignore a queued close event after reopening.
    cancelFrame();
    target = 0;
    progress = 0;
    restoreScroll();
    resetRows();
    setPhase("closed");
  }
  function refreshLayout(event?: Event) {
    if (!dialog.open || !frame || (dialog.clientWidth === measuredWidth && event?.type !== "loadingdone")) return;
    // Reflow invalidates glyph rectangles, not the animation clock. Fade the
    // remaining text rather than jumping to a terminal state.
    for (const row of rows) {
      row.edges = [];
      row.ink.style.removeProperty("clip-path");
      row.caret.hidden = true;
    }
    measuredWidth = dialog.clientWidth;
    paint();
  }
  function settleTransition() {
    if (dialog.open && frame) settled();
  }
  function setReducedMotion(value: boolean) {
    reduced = value;
    if (reduced) settleTransition();
  }
  function dispose() {
    cancelFrame();
    restoreScroll();
    if (dialog.open) dialog.close();
    resetRows();
  }
  return { open, close, nativeClosed, refreshLayout, settleTransition, setReducedMotion, dispose };
}
