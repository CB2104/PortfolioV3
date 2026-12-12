import { describe, expect, it, vi } from "vitest";
import { createDossierScrollCoordinator } from "./dossier-scroll";

describe("dossier scroll coordination", () => {
  it("aligns only the latest opened capability after layout", () => {
    const frames = new Map<number, FrameRequestCallback>();
    let id = 0;
    const request = (callback: FrameRequestCallback) => { frames.set(++id, callback); return id; };
    const cancel = (frame: number) => { frames.delete(frame); };
    const first = { open: true, scrollIntoView: vi.fn() };
    const last = { open: true, scrollIntoView: vi.fn() };
    const coordinator = createDossierScrollCoordinator(request, cancel);
    coordinator.activate(first as unknown as HTMLDetailsElement);
    coordinator.activate(last as unknown as HTMLDetailsElement);
    for (const callback of frames.values()) callback(0);
    expect(first.scrollIntoView).not.toHaveBeenCalled();
    expect(last.scrollIntoView).toHaveBeenCalledOnce();
  });

  it("does not scroll a closed capability and cancels pending work on disposal", () => {
    let callback: FrameRequestCallback | undefined;
    const cancel = vi.fn();
    const coordinator = createDossierScrollCoordinator((next) => { callback = next; return 1; }, cancel);
    const detail = { open: false, scrollIntoView: vi.fn() };
    coordinator.activate(detail as unknown as HTMLDetailsElement);
    callback?.(0);
    expect(detail.scrollIntoView).not.toHaveBeenCalled();
    coordinator.activate(detail as unknown as HTMLDetailsElement);
    coordinator.dispose();
    expect(cancel).toHaveBeenCalledWith(1);
  });
});
