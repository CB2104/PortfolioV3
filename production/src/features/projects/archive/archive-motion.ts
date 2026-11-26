import { createKineticReveal, EDITORIAL_REVEAL_TIMING } from "../../../components/ui/kinetic-reveal";

export const ARCHIVE_MOTION = {
  structureMs: 480,
  cardMs: 380,
  shutterMs: 600,
  staggerMs: 80,
  cardThreshold: 0.08,
  maxStaggerSteps: 4,
  ease: "cubic-bezier(0.2, 0.7, 0.2, 1)",
} as const;

export function archiveStaggerDelay(index: number): number {
  return Math.min(index, ARCHIVE_MOTION.maxStaggerSteps) * ARCHIVE_MOTION.staggerMs;
}

const targets = "[data-archive-intro], [data-archive-toolbar], [data-archive-section-title], [data-archive-card], [data-archive-line]";

/** Enhance the initial DOM only. New filter results never join this entrance. */
export function startArchiveEntrance(root: HTMLElement): () => void {
  if (typeof IntersectionObserver === "undefined" || document.hidden) return () => {};

  const animations = new Set<Animation>();
  const initialNodes = Array.from(root.querySelectorAll<HTMLElement>(targets));
  const order = new Map(initialNodes.map((node, index) => [node, index]));
  const cards = initialNodes.filter((node) => node.hasAttribute("data-archive-card"));
  const initialVisible = new Set(cards.filter((node) => isInViewport(node)));
  const cardOrder = new Map(cards.map((node, index) => [node, index]));
  // Track the most recent intersection separately from the one-shot state.
  const eligibleCards = new Set<HTMLElement>();
  const pendingCards = new Map<HTMLElement, number>();
  const cardAnimations = new Map<HTMLElement, Set<Animation>>();

  function isInViewport(node: HTMLElement) {
    const bounds = node.getBoundingClientRect();
    return bounds.bottom > 0 && bounds.top < window.innerHeight
      && bounds.right > 0 && bounds.left < window.innerWidth;
  }
  let kinetic: ReturnType<typeof createKineticReveal> | undefined;
  let stopped = false;
  let headlineFrame: number | null = null;

  function animate(node: HTMLElement | null, frames: Keyframe[], duration: number, delay = 0, owner?: HTMLElement) {
    if (stopped || !node || typeof node.animate !== "function") return;
    try {
      // No persistent style changes: cancellation or completion restores CSS.
      const animation = node.animate(frames, {
        duration, delay, easing: ARCHIVE_MOTION.ease, fill: "backwards",
      });
      animations.add(animation);
      if (owner) {
        const active = cardAnimations.get(owner) ?? new Set<Animation>();
        active.add(animation);
        cardAnimations.set(owner, active);
      }
      animation.onfinish = () => {
        animations.delete(animation);
        if (owner) {
          const active = cardAnimations.get(owner);
          active?.delete(animation);
          if (!active?.size) cardAnimations.delete(owner);
        }
        animation.cancel();
      };
    } catch {
      // Unsupported animation properties must never conceal content.
    }
  }

  const rise = (node: HTMLElement | null, delay = 0, distance = 8) => {
    animate(node, [
      { opacity: 0.78, transform: `translateY(${distance}px)` },
      { opacity: 1, transform: "translateY(0)" },
    ], ARCHIVE_MOTION.cardMs, delay);
  };

  function reveal(node: HTMLElement) {
    if (node.hasAttribute("data-archive-intro")) {
      const heading = node.querySelector<HTMLElement>("[data-archive-headline]");
      // Font metrics must be stable before measuring glyphs. The observer is
      // one-shot, so do not silently discard the heading while fonts load.
      if (heading) {
        const playHeadline = () => {
          if (stopped || document.hidden || !root.contains(heading)) return;
          try {
            kinetic = createKineticReveal(heading, false, { timing: EDITORIAL_REVEAL_TIMING });
            kinetic.onFrame({ from: 1, to: 1, progress: 1 });
          } catch {
            kinetic?.dispose();
          }
        };
        const fonts = document.fonts;
        if (fonts?.status === "loaded") {
          playHeadline();
        } else if (fonts) {
          // Start after loadingdone has been dispatched, otherwise the core
          // can cancel its own reveal when that event invalidates glyphs.
          void fonts.ready.then(() => {
            if (stopped || document.hidden || !root.contains(heading)) return;
            headlineFrame = requestAnimationFrame(() => {
              headlineFrame = null;
              if (fonts.status === "loaded") playHeadline();
            });
          }).catch(() => { /* Keep the semantic heading visible. */ });
        }
      }
      const copy = node.querySelectorAll<HTMLElement>("[data-archive-intro-copy]");
      copy.forEach((item, index) => rise(item, 50 + index * 65, 4));
    } else if (node.hasAttribute("data-archive-line")) {
      animate(node, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], ARCHIVE_MOTION.structureMs);
    } else {
      // No opacity/transform on the actual search controls. The toolbar's
      // separator and the section headings are decorative entry signals.
      const item = node.hasAttribute("data-archive-toolbar")
        ? node.querySelector<HTMLElement>("[data-archive-result-count]") : node;
      rise(item, 0, 4);
    }
  }

  function cancelPendingCard(node: HTMLElement) {
    const timer = pendingCards.get(node);
    if (timer !== undefined) window.clearTimeout(timer);
    pendingCards.delete(node);
  }

  function cancelCardEffects(node: HTMLElement) {
    cancelPendingCard(node);
    for (const animation of cardAnimations.get(node) ?? []) {
      animation.onfinish = null;
      animations.delete(animation);
      animation.cancel();
    }
    cardAnimations.delete(node);
  }

  function playCard(node: HTMLElement) {
    pendingCards.delete(node);
    if (stopped || document.hidden || !root.contains(node)
      || !eligibleCards.has(node) || !isInViewport(node) || !cardOrder.has(node)) return;
    cardOrder.delete(node); // Consume only once the reveal actually starts.
    const wasInitiallyVisible = initialVisible.has(node);
    animate(node, [
      { opacity: wasInitiallyVisible ? 0.78 : 0.16, transform: "translateY(12px)" },
      { opacity: 1, transform: "translateY(0)" },
    ], ARCHIVE_MOTION.cardMs, 0, node);
    const media = node.querySelector<HTMLElement>("[data-archive-media]");
    if (media && typeof CSS !== "undefined" && CSS.supports("clip-path", "inset(0 0 100% 0)")) {
      animate(media, [
        { clipPath: `inset(0 0 ${wasInitiallyVisible ? 24 : 100}% 0)` },
        { clipPath: "inset(0 0 0 0)" },
      ], ARCHIVE_MOTION.shutterMs, 0, node);
    }
  }

  // Structure retains its earlier entrance behavior. Cards are observed
  // independently, never as descendants of a visible grid or section.
  const observer = new IntersectionObserver((entries) => {
    if (stopped || document.hidden) return;
    const visible = entries.filter((entry) => entry.isIntersecting && order.has(entry.target as HTMLElement))
      .sort((a, b) => (order.get(a.target as HTMLElement) ?? 0) - (order.get(b.target as HTMLElement) ?? 0));
    for (const entry of visible) {
      const node = entry.target as HTMLElement;
      observer.unobserve(node);
      if (!order.delete(node) || !root.contains(node)) continue;
      reveal(node);
    }
  }, { rootMargin: "0px 0px 64px 0px", threshold: 0 });

  const cardObserver = new IntersectionObserver((entries) => {
    if (stopped || document.hidden) return;
    const newlyVisible = new Set<HTMLElement>();
    for (const entry of entries) {
      const node = entry.target as HTMLElement;
      if (!entry.isIntersecting || entry.intersectionRatio < ARCHIVE_MOTION.cardThreshold || !isInViewport(node)) {
        eligibleCards.delete(node);
        newlyVisible.delete(node);
        cancelPendingCard(node);
        // Falling below the entry threshold is not necessarily leaving the
        // viewport (the reveal's own transform can affect intersection).
        if (!entry.isIntersecting || !isInViewport(node)) {
          cancelCardEffects(node);
          if (!cardOrder.has(node)) cardObserver.unobserve(node);
        }
      } else {
        eligibleCards.add(node);
        if (cardOrder.has(node) && !pendingCards.has(node)) newlyVisible.add(node);
      }
    }
    const batch = [...newlyVisible].sort((a, b) => (cardOrder.get(a) ?? 0) - (cardOrder.get(b) ?? 0));
    batch.forEach((node, index) => {
      const delay = archiveStaggerDelay(index);
      if (!delay) playCard(node);
      else pendingCards.set(node, window.setTimeout(() => playCard(node), delay));
    });
  }, { rootMargin: "0px", threshold: [0, ARCHIVE_MOTION.cardThreshold] });

  function stop() {
    if (stopped) return;
    stopped = true;
    observer.disconnect();
    cardObserver.disconnect();
    for (const timer of pendingCards.values()) window.clearTimeout(timer);
    pendingCards.clear();
    eligibleCards.clear();
    initialVisible.clear();
    cardOrder.clear();
    cardAnimations.clear();
    order.clear();
    if (headlineFrame !== null) cancelAnimationFrame(headlineFrame);
    headlineFrame = null;
    kinetic?.dispose();
    for (const animation of animations) {
      animation.onfinish = null;
      animation.cancel();
    }
    animations.clear();
  }

  initialNodes.forEach((node) => {
    if (node.hasAttribute("data-archive-card")) cardObserver.observe(node);
    else observer.observe(node);
  });
  return stop;
}
