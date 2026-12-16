import { afterEach, describe, expect, it, vi } from "vitest";
import { cancelScrollInertia, jumpToDocumentScroll, registerScrollInertiaController } from "./document-scroll";

const cleanups: Array<() => void> = [];
afterEach(() => {
  cleanups.splice(0).reverse().forEach((dispose) => dispose());
  vi.unstubAllGlobals();
});

describe("document scroll ownership", () => {
  it("writes the exact destination after canceling smoothing", () => {
    const events: unknown[] = [];
    vi.stubGlobal("window", { scrollTo: (options: ScrollToOptions) => events.push(options) });
    cleanups.push(registerScrollInertiaController({ cancelInertia: () => events.push("cancel") }));
    jumpToDocumentScroll(532.5);
    expect(events).toEqual(["cancel", { top: 532.5, behavior: "instant" }]);
  });
  it("works without Lenis (reduced motion or before mount)", () => {
    const scrollTo = vi.fn();
    vi.stubGlobal("window", { scrollTo });
    jumpToDocumentScroll(42);
    expect(scrollTo).toHaveBeenCalledWith({ top: 42, behavior: "instant" });
  });
  it("ignores non-finite offsets", () => {
    const scrollTo = vi.fn();
    const cancelInertia = vi.fn();
    vi.stubGlobal("window", { scrollTo });
    cleanups.push(registerScrollInertiaController({ cancelInertia }));
    jumpToDocumentScroll(NaN);
    jumpToDocumentScroll(Infinity);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(cancelInertia).not.toHaveBeenCalled();
  });
  it("old cleanup cannot unregister a newer adapter", () => {
    const first = vi.fn();
    const second = vi.fn();
    const disposeFirst = registerScrollInertiaController({ cancelInertia: first });
    cleanups.push(disposeFirst, registerScrollInertiaController({ cancelInertia: second }));
    disposeFirst();
    cancelScrollInertia();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
  it("cleanup removes the adapter and permits native operation", () => {
    const cancelInertia = vi.fn();
    const dispose = registerScrollInertiaController({ cancelInertia });
    cleanups.push(dispose);
    dispose();
    cancelScrollInertia();
    expect(cancelInertia).not.toHaveBeenCalled();
  });
});
