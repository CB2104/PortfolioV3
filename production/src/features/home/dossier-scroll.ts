import { cancelScrollInertia } from "../../components/layout/document-scroll";

export function createDossierScrollCoordinator(
  request: typeof requestAnimationFrame,
  cancel: typeof cancelAnimationFrame,
) {
  let frame: number | undefined;
  return {
    activate(detail: Pick<HTMLDetailsElement, "open" | "scrollIntoView">) {
      if (frame !== undefined) cancel(frame);
      frame = request(() => {
        frame = undefined;
        if (detail.open) {
          cancelScrollInertia();
          detail.scrollIntoView({ block: "start", behavior: "instant" });
        }
      });
    },
    dispose() {
      if (frame !== undefined) cancel(frame);
      frame = undefined;
    },
  };
}
