import { afterEach, describe, expect, it, vi } from "vitest";
import { archiveStaggerDelay, startArchiveEntrance } from "./archive-motion";
import { createKineticReveal } from "../../../components/ui/kinetic-reveal";

vi.mock("../../../components/ui/kinetic-reveal", () => ({
  createKineticReveal: vi.fn(() => ({ onFrame: vi.fn(), dispose: vi.fn(), disable: vi.fn() })),
  EDITORIAL_REVEAL_TIMING: { minMs: 450, maxMs: 650, perGlyphMs: 24, blinkCycles: 1 },
}));

function setup({ visible = false, hidden = false, supports = true } = {}) {
  vi.useFakeTimers();
  const makeCard = () => {
    let top = visible ? 300 : 1000;
    const animation = { cancel: vi.fn(), onfinish: null as (() => void) | null };
    const mediaAnimation = { cancel: vi.fn(), onfinish: null as (() => void) | null };
    const media = { animate: vi.fn<(frames: Keyframe[], options: KeyframeAnimationOptions) => typeof mediaAnimation>(() => mediaAnimation) };
    const card = {
      hasAttribute: (name: string) => name === "data-archive-card",
      querySelector: () => media,
      getBoundingClientRect: () => ({ top, bottom: top + 300, left: 20, right: 400 }),
      animate: vi.fn<(frames: Keyframe[], options: KeyframeAnimationOptions) => typeof animation>(() => animation),
    };
    return { card, media, animation, mediaAnimation, move: (value: number) => { top = value; } };
  };
  const cards = [makeCard(), makeCard(), makeCard()];
  const nodes = cards.map(({ card }) => card);
  const root = { querySelectorAll: () => nodes, contains: (node: unknown) => nodes.some((item) => item === node) };
  const observe = vi.fn();
  const unobserve = vi.fn();
  const disconnect = vi.fn();
  const callbacks: IntersectionObserverCallback[] = [];
  const options: (IntersectionObserverInit | undefined)[] = [];
  class Observer {
    constructor(callback: IntersectionObserverCallback, config?: IntersectionObserverInit) { callbacks.push(callback); options.push(config); }
    observe = observe;
    unobserve = unobserve;
    disconnect = disconnect;
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("document", { hidden });
  vi.stubGlobal("window", { innerHeight: 800, innerWidth: 1200, setTimeout, clearTimeout });
  vi.stubGlobal("CSS", { supports: () => supports });
  const emit = (items: unknown[], ratio = 0.5, intersecting = true) => callbacks[1]?.(items.map((target) => ({ target, isIntersecting: intersecting, intersectionRatio: ratio })) as IntersectionObserverEntry[], {} as IntersectionObserver);
  return { cards, nodes, root: root as unknown as HTMLElement, observe, unobserve, disconnect, options, emit };
}

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe("archive entrance", () => {
  it("caps stagger delay", () => {
    expect([0, 1, 2, 3, 4, 5, 20].map(archiveStaggerDelay)).toEqual([0, 80, 160, 240, 320, 320, 320]);
  });
  it("observes cards individually without a positive viewport margin", () => {
    const { root, observe, options } = setup();
    const stop = startArchiveEntrance(root);
    expect(observe).toHaveBeenCalledTimes(3);
    expect(options[1]).toEqual({ rootMargin: "0px", threshold: [0, 0.08] });
    stop();
  });
  it("does not animate unseen cards, even with a stale intersecting entry", () => {
    const { root, cards, nodes, emit } = setup();
    const stop = startArchiveEntrance(root);
    emit(nodes);
    vi.runAllTimers();
    for (const { card, media } of cards) { expect(card.animate).not.toHaveBeenCalled(); expect(media.animate).not.toHaveBeenCalled(); }
    stop();
  });
  it("reveals successive viewport groups once and in DOM order", () => {
    const { root, cards, nodes, emit } = setup();
    const stop = startArchiveEntrance(root);
    cards[0].move(600); cards[1].move(600);
    emit([nodes[1], nodes[0]]);
    expect(cards[0].card.animate).toHaveBeenCalledTimes(1);
    expect(cards[1].card.animate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(79);
    expect(cards[1].card.animate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(cards[1].card.animate).toHaveBeenCalledTimes(1);
    expect(cards[2].card.animate).not.toHaveBeenCalled();
    cards[2].move(600); emit([nodes[2]]);
    expect(cards[2].card.animate).toHaveBeenCalledTimes(1);
    emit(nodes); vi.runAllTimers();
    expect(cards.every(({ card }) => card.animate.mock.calls.length === 1)).toBe(true);
    stop();
  });
  it("does not consume a card below the entry threshold", () => {
    const { root, cards, nodes, emit } = setup();
    const stop = startArchiveEntrance(root);
    cards[0].move(790); emit([nodes[0]], 0.03);
    expect(cards[0].card.animate).not.toHaveBeenCalled();
    cards[0].move(700); emit([nodes[0]], 0.3);
    expect(cards[0].card.animate).toHaveBeenCalledTimes(1);
    stop();
  });
  it("rearms a delayed card that leaves before its turn", () => {
    const { root, cards, nodes, emit } = setup({ visible: true });
    const stop = startArchiveEntrance(root);
    emit(nodes.slice(0, 2));
    cards[1].move(-500); emit([nodes[1]], 0, false);
    vi.runAllTimers();
    expect(cards[1].card.animate).not.toHaveBeenCalled();
    cards[1].move(500); emit([nodes[1]]);
    expect(cards[1].card.animate).toHaveBeenCalledTimes(1);
    stop();
  });
  it("cancels running effects on exit without replaying consumed cards", () => {
    const { root, cards, nodes, emit } = setup({ visible: true });
    const stop = startArchiveEntrance(root);
    emit([nodes[0]]);
    emit([nodes[0]], 0.03); // A small visible fraction should not cancel an active reveal.
    expect(cards[0].animation.cancel).not.toHaveBeenCalled();
    cards[0].move(-500); emit([nodes[0]], 0, false);
    expect(cards[0].animation.cancel).toHaveBeenCalledTimes(1);
    expect(cards[0].mediaAnimation.cancel).toHaveBeenCalledTimes(1);
    cards[0].move(500); emit([nodes[0]]);
    expect(cards[0].card.animate).toHaveBeenCalledTimes(1);
    stop();
  });
  it("cancels active and scheduled animations and ignores callbacks after interruption", () => {
    const { root, cards, nodes, disconnect, emit } = setup({ visible: true });
    const stop = startArchiveEntrance(root);
    emit(nodes.slice(0, 2)); stop(); stop(); emit([nodes[2]]); vi.runAllTimers();
    expect(disconnect).toHaveBeenCalledTimes(2);
    expect(cards[0].animation.cancel).toHaveBeenCalledTimes(1);
    expect(cards[0].mediaAnimation.cancel).toHaveBeenCalledTimes(1);
    expect(cards[1].card.animate).not.toHaveBeenCalled();
    expect(cards[2].card.animate).not.toHaveBeenCalled();
  });
  it("does not require IntersectionObserver to show the static page", () => {
    const { root, cards } = setup(); vi.stubGlobal("IntersectionObserver", undefined);
    startArchiveEntrance(root)(); expect(cards[0].card.animate).not.toHaveBeenCalled();
  });
  it("uses a partial shutter on initial visible media and a full shutter on later cards", () => {
    const first = setup({ visible: true }); const stopFirst = startArchiveEntrance(first.root);
    first.emit([first.nodes[0]]);
    expect(first.cards[0].media.animate.mock.calls[0]?.[0][0].clipPath).toBe("inset(0 0 24% 0)");
    stopFirst();
    const later = setup(); const stopLater = startArchiveEntrance(later.root);
    later.cards[0].move(700); later.emit([later.nodes[0]]);
    expect(later.cards[0].media.animate.mock.calls[0]?.[0][0].clipPath).toBe("inset(0 0 100% 0)");
    stopLater();
  });
  it("keeps media visible if clip-path is unsupported", () => {
    const { root, cards, nodes, emit } = setup({ visible: true, supports: false });
    const stop = startArchiveEntrance(root); emit([nodes[0]]);
    expect(cards[0].media.animate).not.toHaveBeenCalled(); expect(cards[0].card.animate).toHaveBeenCalledTimes(1); stop();
  });
  it("skips entrance when the document is hidden", () => {
    const { root, observe } = setup({ hidden: true }); startArchiveEntrance(root)(); expect(observe).not.toHaveBeenCalled();
  });
  it("releases completed effects without cancelling them twice", () => {
    const { root, cards, nodes, emit } = setup({ visible: true }); const stop = startArchiveEntrance(root);
    emit([nodes[0]]); cards[0].animation.onfinish?.(); stop(); expect(cards[0].animation.cancel).toHaveBeenCalledTimes(1);
  });
});

function setupHeadline() {
  const heading = {};
  const intro = {
    hasAttribute: (name: string) => name === "data-archive-intro",
    querySelector: () => heading,
    querySelectorAll: () => [],
  };
  const root = { querySelectorAll: () => [intro], contains: (node: unknown) => node === intro || node === heading };
  let deliver: IntersectionObserverCallback = () => {};
  class Observer {
    constructor(callback: IntersectionObserverCallback, config?: IntersectionObserverInit) { if (config?.rootMargin !== "0px") deliver = callback; }
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  let resolveFonts: () => void = () => {};
  const fonts = { status: "loading", ready: new Promise<void>((resolve) => { resolveFonts = resolve; }) };
  const frames = new Map<number, FrameRequestCallback>();
  let nextFrame = 0;
  vi.stubGlobal("document", { hidden: false, fonts });
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frames.set(++nextFrame, callback); return nextFrame; });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => { frames.delete(id); });
  const emit = () => deliver([{ target: intro, isIntersecting: true }] as unknown as IntersectionObserverEntry[], {} as IntersectionObserver);
  const finishFonts = async () => { fonts.status = "loaded"; resolveFonts(); await fonts.ready; };
  const flushFrames = () => { for (const [id, callback] of frames) { frames.delete(id); callback(0); } };
  return { root: root as unknown as HTMLElement, heading, emit, finishFonts, flushFrames };
}

describe("archive kinetic font readiness", () => {
  it("starts the kinetic controller once fonts settle after initial intersection", async () => {
    const { root, heading, emit, finishFonts, flushFrames } = setupHeadline();
    const stop = startArchiveEntrance(root);
    emit();
    expect(createKineticReveal).not.toHaveBeenCalled();
    await finishFonts();
    flushFrames();
    expect(createKineticReveal).toHaveBeenCalledTimes(1);
    expect(createKineticReveal).toHaveBeenCalledWith(heading, false, expect.any(Object));
    emit();
    expect(createKineticReveal).toHaveBeenCalledTimes(1);
    stop();
  });
  it("does not start a delayed headline after interruption", async () => {
    const { root, emit, finishFonts, flushFrames } = setupHeadline();
    const stop = startArchiveEntrance(root);
    emit();
    stop();
    await finishFonts();
    flushFrames();
    expect(createKineticReveal).not.toHaveBeenCalled();
  });
  it("cancels a scheduled headline frame on cleanup", async () => {
    const { root, emit, finishFonts, flushFrames } = setupHeadline();
    const stop = startArchiveEntrance(root);
    emit();
    await finishFonts();
    stop();
    flushFrames();
    expect(createKineticReveal).not.toHaveBeenCalled();
  });
});
