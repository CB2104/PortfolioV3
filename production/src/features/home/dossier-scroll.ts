import { scrollToDocumentElement } from "../../components/layout/document-scroll";

export function createDossierScrollCoordinator(
  request: typeof requestAnimationFrame,
  cancel: typeof cancelAnimationFrame,
) {
  let frame: number | undefined;
  return {
    activate(detail: HTMLDetailsElement) {
      if (frame !== undefined) cancel(frame);
      frame = request(() => {
        frame = undefined;
        if (detail.open) scrollToDocumentElement(detail);
      });
    },
    dispose() {
      if (frame !== undefined) cancel(frame);
      frame = undefined;
    },
  };
}
