import { afterEach, describe, expect, it, vi } from "vitest";

import { createHeroSceneLifecycle } from "./createHeroSceneLifecycle";

function setupAnimationFrame() {
  const frames = new Map<number, FrameRequestCallback>();
  let nextId = 0;

  const requestAnimationFrame = vi.fn(
    (callback: FrameRequestCallback): number => {
      const id = ++nextId;
      frames.set(id, callback);
      return id;
    },
  );

  const cancelAnimationFrame = vi.fn((id: number): void => {
    frames.delete(id);
  });

  vi.stubGlobal("window", {
    requestAnimationFrame,
    cancelAnimationFrame,
  });

  return {
    frames,
    requestAnimationFrame,
    cancelAnimationFrame,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createHeroSceneLifecycle", () => {
  it("programa un solo RAF pendiente", () => {
    const raf = setupAnimationFrame();
    const lifecycle = createHeroSceneLifecycle();
    const render = vi.fn();

    lifecycle.requestFrame(render);
    lifecycle.requestFrame(render);

    expect(raf.requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(lifecycle.hasPendingFrame).toBe(true);

    raf.frames.get(1)?.(16);

    expect(render).toHaveBeenCalledOnce();
    expect(render).toHaveBeenCalledWith(16);
    expect(lifecycle.hasPendingFrame).toBe(false);

    lifecycle.requestFrame(render);

    expect(raf.requestAnimationFrame).toHaveBeenCalledTimes(2);

    lifecycle.dispose();
  });

  it("cancela frames y bloquea callbacks después del dispose", () => {
    const raf = setupAnimationFrame();
    const lifecycle = createHeroSceneLifecycle();
    const render = vi.fn();

    lifecycle.requestFrame(render);

    // Conservamos el callback para simular una entrega tardía.
    const pendingCallback = raf.frames.get(1);

    lifecycle.dispose();

    expect(lifecycle.disposed).toBe(true);
    expect(lifecycle.signal.aborted).toBe(true);
    expect(lifecycle.hasPendingFrame).toBe(false);
    expect(raf.cancelAnimationFrame).toHaveBeenCalledWith(1);

    pendingCallback?.(32);

    expect(render).not.toHaveBeenCalled();

    lifecycle.requestFrame(render);

    expect(raf.requestAnimationFrame).toHaveBeenCalledTimes(1);
  });

  it("libera los recursos una sola vez", () => {
    const lifecycle = createHeroSceneLifecycle();

    const disposeResource = vi.fn();

    lifecycle.ownResource({
      dispose: disposeResource,
    });

    lifecycle.dispose();
    lifecycle.dispose();

    expect(disposeResource).toHaveBeenCalledOnce();

    const disposeLateResource = vi.fn();

    lifecycle.ownResource({
      dispose: disposeLateResource,
    });

    expect(disposeLateResource).toHaveBeenCalledOnce();
  });

  it("desconecta los observers durante el cleanup", () => {
    const lifecycle = createHeroSceneLifecycle();

    const disconnectResize = vi.fn();
    const disconnectIntersection = vi.fn();

    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe(): void {}

        disconnect(): void {
          disconnectResize();
        }
      },
    );

    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe(): void {}

        disconnect(): void {
          disconnectIntersection();
        }
      },
    );

    const target = {} as Element;

    lifecycle.observeResize(target, () => {});
    lifecycle.observeIntersection(target, () => {});

    lifecycle.dispose();
    lifecycle.dispose();

    expect(disconnectResize).toHaveBeenCalledOnce();
    expect(disconnectIntersection).toHaveBeenCalledOnce();
  });
});
