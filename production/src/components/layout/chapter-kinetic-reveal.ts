import { createKineticReveal } from "../ui/kinetic-reveal";

// The chapter tracker owns the selection; this adapter only presents it.
const DELETE_MS = 300;

export function createChapterKineticReveal(
  root: HTMLElement,
  initialIndex: number,
  reducedMotion: boolean,
) {
  const items = Array.from(root.querySelectorAll<HTMLElement>("[data-kinetic-item]"));
  let reveal = createKineticReveal(root, reducedMotion, { measureUntransformed: true });
  let visibleIndex = initialIndex;
  let latestIndex = initialIndex;
  let frame = 0;
  let deleting = false;
  let disposed = false;

  function show(index: number) {
    for (const item of items) {
      item.toggleAttribute("data-chapter-visible", item.dataset.kineticItem === String(index));
    }
    visibleIndex = index;
  }

  function settleImmediately() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    deleting = false;
    reveal.dispose();
    show(latestIndex);
    reveal = createKineticReveal(root, reducedMotion, { measureUntransformed: true });
  }

  function canAnimate() {
    return !reducedMotion && !document.hidden &&
      document.fonts?.status === "loaded" &&
      typeof CSS !== "undefined" &&
      CSS.supports("clip-path", "polygon(0 0, 100% 0, 100% 100%, 0 100%)") &&
      root.clientWidth > 0 && root.clientHeight > 0;
  }

  function setChapter(index: number) {
    if (disposed || !items.some((item) => item.dataset.kineticItem === String(index))) return;
    latestIndex = index;
    if (!canAnimate()) {
      settleImmediately();
      return;
    }
    // Coalesce intermediate scroll targets. Never queue a backlog of labels.
    if (deleting || index === visibleIndex) return;
    const from = visibleIndex;
    const firstTarget = index;
    const started = performance.now();
    deleting = true;
    reveal.onFrame({ from, to: firstTarget, progress: 0 });

    function tick(now: number) {
      frame = 0;
      if (disposed) return;
      if (!canAnimate()) {
        settleImmediately();
        return;
      }
      const progress = Math.min(1, Math.max(0, (now - started) / DELETE_MS));
      // The shared controller completes deletion at morph progress 0.5.
      reveal.onFrame({ from, to: firstTarget, progress: progress * 0.5 });
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
        return;
      }
      deleting = false;
      show(latestIndex);
      reveal.onFrame({ from: latestIndex, to: latestIndex, progress: 1 });
    }
    frame = requestAnimationFrame(tick);
  }

  show(initialIndex);
  const onResize = () => settleImmediately();
  const onVisibilityChange = () => {
    if (document.hidden) settleImmediately();
  };
  window.addEventListener("resize", onResize);
  document.fonts?.addEventListener("loadingdone", onResize);
  document.addEventListener("visibilitychange", onVisibilityChange);

  return {
    setChapter,
    dispose() {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      reveal.dispose();
      window.removeEventListener("resize", onResize);
      document.fonts?.removeEventListener("loadingdone", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      show(latestIndex);
    },
  };
}
