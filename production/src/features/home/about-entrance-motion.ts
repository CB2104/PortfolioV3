/** Presentation-only clock. It never writes scroll, story progress or renderer state. */
export const ABOUT_ENTRANCE_DURATION = { wide: 1.12, compact: 0.86 } as const;

function easeOut(progress: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (progress - start) / (end - start)));
  return 1 - (1 - t) ** 3;
}

export function getAboutEntranceFrame(progress: number) {
  const p = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 1;
  return {
    apertureX: 100 * easeOut(p, 0, 0.52),
    apertureY: 100 * easeOut(p, 0.04, 0.68),
    mastheadMask: 100 * (1 - easeOut(p, 0.12, 0.48)),
    headlineMask: 100 * (1 - easeOut(p, 0.20, 0.67)),
    portraitMask: 50 * (1 - easeOut(p, 0.24, 0.88)),
  };
}

export function shouldAnimateAboutEntrance(options: {
  reducedMotion: boolean;
  documentHidden: boolean;
  directDestination: boolean;
  top: number;
  viewportHeight: number;
}) {
  return !options.reducedMotion && !options.documentHidden && !options.directDestination &&
    Number.isFinite(options.top) && Number.isFinite(options.viewportHeight) &&
    options.viewportHeight > 0 && options.top >= options.viewportHeight;
}

const properties = {
  apertureX: '--about-aperture-x',
  apertureY: '--about-aperture-y',
  mastheadMask: '--about-aperture-masthead',
  headlineMask: '--about-aperture-headline',
  portraitMask: '--about-aperture-portrait',
} as const;

export function paintAboutEntrance(panel: HTMLElement, progress: number) {
  const frame = getAboutEntranceFrame(progress);
  for (const key of Object.keys(properties) as (keyof typeof properties)[]) {
    panel.style.setProperty(properties[key], `${frame[key]}%`);
  }
}

export function clearAboutEntrance(panel: HTMLElement) {
  panel.removeAttribute('data-about-aperture');
  for (const property of Object.values(properties)) panel.style.removeProperty(property);
}

function isDirectDestination(root: HTMLElement) {
  if (!location.hash) return false;
  let id: string;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return false; }
  const target = document.getElementById(id);
  return !!target && (root.contains(target) ||
    Boolean(root.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING));
}

type EntranceDriver = (duration: number, update: (progress: number) => void, complete: () => void) => () => void;

/** One-shot entrance. The driver owns only a normalized presentation clock. */
export function mountAboutEntrance({ root, panel, reducedMotion, markVisited, animate }: {
  root: HTMLElement;
  panel: HTMLElement;
  reducedMotion: boolean;
  markVisited: () => void;
  animate: EntranceDriver;
}): () => void {
  const viewportHeight = () => Math.min(window.innerHeight, window.visualViewport?.height ?? window.innerHeight);
  const supportsMask = typeof CSS !== 'undefined' && CSS.supports('clip-path', 'inset(0%)') &&
    !window.matchMedia('(forced-colors: active)').matches;
  if (!supportsMask || typeof IntersectionObserver === 'undefined' || !shouldAnimateAboutEntrance({
    reducedMotion, documentHidden: document.hidden, directDestination: isDirectDestination(root),
    top: panel.getBoundingClientRect().top, viewportHeight: viewportHeight(),
  })) {
    markVisited();
    clearAboutEntrance(panel);
    return () => {};
  }

  const events = new AbortController();
  const signal = events.signal;
  let stopAnimation: (() => void) | undefined;
  let finished = false;
  let running = false;

  const dispose = () => {
    if (finished) return;
    finished = true;
    observer.disconnect();
    events.abort();
    stopAnimation?.();
    clearAboutEntrance(panel);
  };
  const finish = () => {
    if (finished) return;
    if (!running) markVisited();
    dispose();
  };
  const isPastOrAdvanced = () => {
    const rect = root.getBoundingClientRect();
    const storyProgress = Number(panel.style.getPropertyValue('--about-progress'));
    return rect.bottom <= 0 || (panel.dataset.storyPinned === 'true' && storyProgress >= 0.30);
  };
  const start = () => {
    if (finished || running) return;
    if (document.hidden || isDirectDestination(root) || isPastOrAdvanced()) { finish(); return; }
    running = true;
    markVisited();
    observer.disconnect();
    const compact = window.matchMedia('(max-width: 700px), (max-height: 500px)').matches;
    stopAnimation = animate(compact ? ABOUT_ENTRANCE_DURATION.compact : ABOUT_ENTRANCE_DURATION.wide,
      (p) => { if (!finished) paintAboutEntrance(panel, p); }, finish);
    if (finished) stopAnimation();
  };

  // Only arm while completely below the viewport; SSR and deep links stay visible.
  paintAboutEntrance(panel, 0);
  panel.setAttribute('data-about-aperture', '');
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) start();
  }, { threshold: 0 });
  observer.observe(panel);

  const onScroll = () => {
    if (isPastOrAdvanced()) finish();
    else if (running && panel.getBoundingClientRect().top >= viewportHeight()) finish();
  };
  const onHashChange = () => { if (isDirectDestination(root)) finish(); };
  const onVisibility = () => { if (document.hidden) finish(); };
  const onRestore = (event: PageTransitionEvent) => { if (event.persisted) finish(); };
  const onInteractiveHover = (event: PointerEvent) => {
    if (running && event.target instanceof Element && event.target.closest('a, button')) finish();
  };
  // Never delay a control, even if its visual sheet has not finished opening.
  panel.addEventListener('focusin', finish, { capture: true, signal });
  panel.addEventListener('pointerdown', finish, { capture: true, signal });
  panel.addEventListener('pointerover', onInteractiveHover, { passive: true, signal });
  window.addEventListener('scroll', onScroll, { passive: true, signal });
  window.addEventListener('hashchange', onHashChange, { signal });
  window.addEventListener('popstate', finish, { signal });
  window.addEventListener('pagehide', finish, { signal });
  window.addEventListener('pageshow', onRestore, { signal });
  document.addEventListener('visibilitychange', onVisibility, { signal });
  // A resize/orientation change invalidates the framing. Leave the final UI intact.
  window.matchMedia('(orientation: landscape)').addEventListener('change', finish, { signal });
  return dispose;
}
