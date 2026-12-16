export type PreviewIntent = "hover" | "manual";

/** One owner per mounted explorer. Explicit playback takes precedence over hover. */
export function createPreviewCoordinator() {
  let active: { stop: () => void; intent: PreviewIntent } | undefined;
  let suspended = false;
  return {
    claim(stop: () => void, intent: PreviewIntent): boolean {
      if (suspended) return false;
      if (active?.stop === stop) { active.intent = intent; return true; }
      if (active?.intent === "manual" && intent === "hover") return false;
      const previous = active;
      active = { stop, intent };
      previous?.stop();
      return true;
    },
    release(stop: () => void) {
      if (active?.stop === stop) active = undefined;
    },
    setSuspended(value: boolean) {
      suspended = value;
      if (value) { const previous = active; active = undefined; previous?.stop(); }
    },
  };
}
export type PreviewCoordinator = ReturnType<typeof createPreviewCoordinator>;
