type DisposableResource = {
  dispose(): void;
};

export function createHeroSceneLifecycle() {
  const controller = new AbortController();
  const resources = new Set<DisposableResource>();
  const cleanups: Array<() => void> = [];

  let frameId: number | null = null;

  const signal = controller.signal;

  function cancelFrame(): void {
    if (frameId === null) return;

    window.cancelAnimationFrame(frameId);
    frameId = null;
  }

  function requestFrame(callback: FrameRequestCallback): void {
    if (signal.aborted || frameId !== null) return;

    frameId = window.requestAnimationFrame((timestamp) => {
      frameId = null;

      if (signal.aborted) return;

      callback(timestamp);
    });
  }

  function ownResource<T extends DisposableResource>(resource: T): T {
    if (signal.aborted) {
      resource.dispose();
      return resource;
    }

    resources.add(resource);
    return resource;
  }

  function observeResize(
    target: Element,
    callback: ResizeObserverCallback,
  ): void {
    if (signal.aborted) return;

    const observer = new ResizeObserver(callback);
    observer.observe(target);

    cleanups.push(() => observer.disconnect());
  }

  function observeIntersection(
    target: Element,
    callback: IntersectionObserverCallback,
  ): void {
    if (signal.aborted || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(callback);
    observer.observe(target);

    cleanups.push(() => observer.disconnect());
  }

  function dispose(): void {
    if (signal.aborted) return;

    // Cancela fetch, Workers y listeners asociados al signal.
    controller.abort();

    // Detiene cualquier frame pendiente.
    cancelFrame();

    // Desconecta observers.
    for (let index = cleanups.length - 1; index >= 0; index--) {
      cleanups[index]();
    }

    cleanups.length = 0;

    // Libera los recursos gráficos registrados.
    for (const resource of resources) {
      resource.dispose();
    }

    resources.clear();
  }

  return {
    signal,

    get disposed(): boolean {
      return signal.aborted;
    },

    get hasPendingFrame(): boolean {
      return frameId !== null;
    },

    requestFrame,
    cancelFrame,
    ownResource,
    observeResize,
    observeIntersection,
    dispose,
  };
}
