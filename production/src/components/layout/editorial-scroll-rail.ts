import { jumpToDocumentScroll } from "./document-scroll";

export const SCROLL_RAIL_STEPS = 1000;
export const SCROLL_RAIL_QUERY = "(min-width: 801px) and (min-height: 501px) and (any-pointer: fine) and (forced-colors: none)";

export function scrollRange(height: number, viewport: number): number {
  return Math.max(0, height - viewport);
}

/** Last editorial position: the footer is just below the viewport. */
export function editorialScrollRange(documentRange: number, viewport: number, footerOffset?: number): number {
  if (footerOffset === undefined || !Number.isFinite(footerOffset)) return Math.max(0, documentRange);
  // Floor to avoid requesting a fractional scroll position inside the footer.
  return Math.max(0, Math.min(documentRange, Math.floor(footerOffset - viewport)));
}

export function scrollFraction(position: number, range: number): number {
  return range > 0 ? Math.min(1, Math.max(0, position / range)) : 0;
}

export function scrollTarget(value: number, range: number): number {
  return scrollFraction(value, SCROLL_RAIL_STEPS) * Math.max(0, range);
}

export function railKeyboardTarget(key: string, position: number, range: number, viewport: number): number | null {
  let target: number;
  switch (key) {
    case "ArrowUp": case "ArrowLeft": target = position - 40; break;
    case "ArrowDown": case "ArrowRight": target = position + 40; break;
    case "PageUp": target = position - viewport * 0.9; break;
    case "PageDown": target = position + viewport * 0.9; break;
    case "Home": target = 0; break;
    case "End": target = range; break;
    default: return null;
  }
  return Math.max(0, Math.min(range, target));
}

/** Use one scrolling element for position, range and viewport. */
export function readDocumentScroll() {
  const root = document.scrollingElement ?? document.documentElement;
  const viewport = root.clientHeight;
  const range = scrollRange(root.scrollHeight, viewport);
  return { position: Math.max(0, Math.min(range, root.scrollTop)), range, viewport };
}

/** Preserve the native document range separately from the editorial range. */
export function readEditorialScroll(footer: HTMLElement | null | undefined) {
  const { position, range: documentRange, viewport } = readDocumentScroll();
  const footerTop = footer?.getBoundingClientRect().top;
  const range = editorialScrollRange(documentRange, viewport, footerTop === undefined ? undefined : position + footerTop);
  return { position, range, viewport, footerTop };
}

/** Scroll position remains owned by the browser; no React render on scroll. */
export function createEditorialScrollRail({
  track, input, markers, sections, footer, reducedMotion, schedule,
}: {
  track: HTMLElement;
  input: HTMLInputElement;
  markers: readonly HTMLElement[];
  sections: readonly (HTMLElement | null)[];
  footer: HTMLElement | null | undefined;
  reducedMotion: boolean;
  schedule: () => void;
}) {
  const media = window.matchMedia(SCROLL_RAIL_QUERY);
  let lastValue = -1;
  let lastPosition: number | null = null;
  let discovered = track.hasAttribute("data-discovered");
  let dragging = false;
  let dragPointer: number | null = null;
  let ready = false;
  let previousFraction = -1;
  let previousActive = -1;
  let previousGeometry = "";
  let margins: number[] = [];
  const valueLabel = track.querySelector<HTMLElement>("[data-scroll-rail-value]");
  const locale = document.documentElement.lang === "es" ? "es" : "en";
  const getScroll = () => readEditorialScroll(footer);
  const clearDrag = () => {
    dragging = false;
    dragPointer = null;
    track.removeAttribute("data-dragging");
  };
  function sync(position: number, range: number, headerBottom: number, tops: readonly (number | undefined)[], active: number, footerOverlap: number) {
    const enabled = media.matches && footerOverlap <= 1 && range > 2 && track.getBoundingClientRect().height >= 48;
    // Read geometry before writing style or input state. Section scroll margins
    // depend on viewport/font size; refresh on geometry changes, not every scroll.
    const geometry = `${document.documentElement.clientWidth}:${document.documentElement.clientHeight}:${range}:${headerBottom}`;
    if (enabled && geometry !== previousGeometry) {
      margins = sections.map(section => section ? Number.parseFloat(getComputedStyle(section).scrollMarginTop) : NaN);
      previousGeometry = geometry;
    }
    if (ready !== enabled) {
      ready = enabled;
      track.toggleAttribute("data-ready", enabled);
      input.disabled = !enabled;
      if (!enabled) { clearDrag(); track.removeAttribute("data-discovery"); }
    }
    if (!enabled) { lastPosition = position; return; }
    const fraction = scrollFraction(position, range);
    const value = Math.round(fraction * SCROLL_RAIL_STEPS);
    if (value !== lastValue || input.value !== String(value)) {
      // Never fight the browser’s native range pointer interaction.
      if (!dragging) input.value = String(value);
      if (valueLabel) valueLabel.textContent = `${Math.round(fraction * 100)}%`;
      input.setAttribute("aria-valuetext", `${Math.round(fraction * 100)}%${locale === "es" ? " del contenido" : " of content"}`);
      lastValue = value;
    }
    if (fraction !== previousFraction) {
      track.style.setProperty("--scroll-progress", String(fraction));
      previousFraction = fraction;
    }
    // Markers represent real anchor positions, not equally sized chapters.
    sections.forEach((section, index) => {
      const marker = markers[index];
      if (!marker) return;
      const top = tops[index];
      const hidden = !section || top === undefined;
      if (marker.hidden !== hidden) marker.hidden = hidden;
      if (!section || top === undefined) return;
      const margin = margins[index];
      const offset = scrollFraction(top + position - (Number.isFinite(margin) ? margin : headerBottom), range);
      const normalized = offset.toFixed(6);
      if (marker.style.getPropertyValue("--chapter-offset") !== normalized) marker.style.setProperty("--chapter-offset", normalized);
      if (active !== previousActive) marker.toggleAttribute("data-active", index === active);
    });
    previousActive = active;
    if (!discovered && !reducedMotion && !dragging && lastPosition !== null && Math.abs(position - lastPosition) >= 2) {
      discovered = true;
      track.setAttribute("data-discovered", "");
      track.setAttribute("data-discovery", "");
    }
    lastPosition = position;
  }
  const onInput = () => {
    if (!ready) return;
    const { range, footerTop, viewport } = getScroll();
    if (footerTop !== undefined && footerTop < viewport - 1) { schedule(); return; }
    jumpToDocumentScroll(scrollTarget(input.valueAsNumber, range));
    schedule();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!ready || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const { position, range, viewport, footerTop } = getScroll();
    if (footerTop !== undefined && footerTop < viewport - 1) { schedule(); return; }
    const target = railKeyboardTarget(event.key, position, range, viewport);
    if (target === null) return;
    event.preventDefault();
    jumpToDocumentScroll(target);
    schedule();
  };
  const onPointerDown = (event: PointerEvent) => {
    if (!ready || event.button !== 0 || !event.isPrimary) return;
    dragging = true;
    dragPointer = event.pointerId;
    discovered = true;
    track.setAttribute("data-discovered", "");
    track.setAttribute("data-dragging", "");
    track.removeAttribute("data-discovery");
  };
  const onPointerEnd = (event: PointerEvent) => { if (event.pointerId === dragPointer) { clearDrag(); schedule(); } };
  const onBlur = () => { clearDrag(); schedule(); };
  const onMedia = () => { clearDrag(); schedule(); };
  const onAnimationEnd = () => track.removeAttribute("data-discovery");
  input.addEventListener("input", onInput);
  input.addEventListener("keydown", onKeyDown);
  input.addEventListener("pointerdown", onPointerDown);
  input.addEventListener("lostpointercapture", onPointerEnd);
  window.addEventListener("pointerup", onPointerEnd);
  window.addEventListener("pointercancel", onPointerEnd);
  window.addEventListener("blur", onBlur);
  media.addEventListener("change", onMedia);
  track.addEventListener("animationend", onAnimationEnd);
  return { sync, dispose() {
    input.removeEventListener("input", onInput);
    input.removeEventListener("keydown", onKeyDown);
    input.removeEventListener("pointerdown", onPointerDown);
    input.removeEventListener("lostpointercapture", onPointerEnd);
    window.removeEventListener("pointerup", onPointerEnd);
    window.removeEventListener("pointercancel", onPointerEnd);
    window.removeEventListener("blur", onBlur);
    media.removeEventListener("change", onMedia);
    track.removeEventListener("animationend", onAnimationEnd);
    clearDrag();
    track.removeAttribute("data-ready");
    track.removeAttribute("data-discovery");
    input.disabled = true;
  } };
}
