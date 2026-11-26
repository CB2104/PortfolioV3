export type ParticleContact = Readonly<{
  pointerId: number;
  pointerType: string;
  x: number;
  y: number;
  timestamp: number;
}>;

type PointerInputOptions = {
  stage: HTMLElement;
  signal: AbortSignal;
  canInteract: () => boolean;
  schedule: () => void;
  onHoverEnd?: () => void;
  onSingleTap?: (start: ParticleContact, end: ParticleContact) => void;
};

/** One latest sample per pointer per frame; touch contacts have independent lifetimes. */
export function createParticlePointerInput({ stage, signal, canInteract, schedule, onHoverEnd, onSingleTap }: PointerInputOptions) {
  const touches = new Map<number, ParticleContact>();
  const pending = new Map<number, ParticleContact>();
  let multipleTouches = false;

  function sample(event: PointerEvent): ParticleContact {
    return { pointerId: event.pointerId, pointerType: event.pointerType, x: event.clientX, y: event.clientY, timestamp: performance.now() };
  }

  function release(pointerId: number): void {
    try {
      if (stage.hasPointerCapture(pointerId)) stage.releasePointerCapture(pointerId);
    } catch { /* the browser may already have released a cancelled touch */ }
  }

  function clear(): void {
    const ids = Array.from(touches.keys());
    touches.clear();
    pending.clear();
    multipleTouches = false;
    for (const id of ids) release(id);
  }

  function down(event: PointerEvent): void {
    if (event.pointerType !== "touch" || !canInteract()) return;
    const contact = sample(event);
    if (!touches.size) multipleTouches = false;
    else multipleTouches = true;
    touches.set(event.pointerId, contact);
    pending.set(event.pointerId, contact);
    // A touch stays associated with the image even when it moves outside it.
    try { stage.setPointerCapture(event.pointerId); } catch { /* implicit capture may already have ended */ }
    schedule();
  }

  function move(event: PointerEvent): void {
    if (!canInteract() || (event.pointerType === "touch" && !touches.has(event.pointerId))) return;
    pending.set(event.pointerId, sample(event));
    schedule();
  }

  function up(event: PointerEvent): void {
    if (event.pointerType !== "touch") return;
    const start = touches.get(event.pointerId);
    if (!start) return;
    touches.delete(event.pointerId);
    // Keep the pending down/move: a fast tap can finish before the next RAF.
    release(event.pointerId);
    if (canInteract() && !multipleTouches) onSingleTap?.(start, sample(event));
    schedule();
  }

  function cancel(event: PointerEvent): void {
    if (event.pointerType === "touch") {
      // Ignore lostpointercapture after normal pointerup (pending tap is valid).
      if (!touches.delete(event.pointerId)) return;
      pending.delete(event.pointerId);
      release(event.pointerId);
    } else {
      pending.delete(event.pointerId);
      onHoverEnd?.();
    }
    schedule();
  }

  function leave(event: PointerEvent): void {
    if (event.pointerType !== "touch") cancel(event);
  }

  function blur(): void {
    clear();
    onHoverEnd?.();
    schedule();
  }

  const options = { passive: true, signal };
  stage.addEventListener("pointerdown", down, options);
  stage.addEventListener("pointermove", move, options);
  stage.addEventListener("pointerup", up, options);
  stage.addEventListener("pointercancel", cancel, options);
  stage.addEventListener("lostpointercapture", cancel, options);
  stage.addEventListener("pointerleave", leave, options);
  window.addEventListener("blur", blur, options);
  signal.addEventListener("abort", clear, { once: true });

  return {
    clear,
    get hasPending() { return pending.size > 0; },
    get hasActiveTouches() { return touches.size > 0; },
    drain(): ParticleContact[] {
      const samples = Array.from(pending.values());
      pending.clear();
      return samples;
    },
  };
}
