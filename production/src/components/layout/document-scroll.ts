/** Exact position corrections stay native. Deliberate section navigation can opt into the active controller.
 */
export type ScrollInertiaController = {
  cancelInertia: () => void;
  scrollToElement?: (target: HTMLElement) => boolean;
};

let activeController: ScrollInertiaController | undefined;

export function registerScrollInertiaController(controller: ScrollInertiaController) {
  activeController = controller;
  return () => {
    if (activeController === controller) activeController = undefined;
  };
}

export function cancelScrollInertia() {
  activeController?.cancelInertia();
}

export function jumpToDocumentScroll(top: number) {
  if (!Number.isFinite(top)) return;
  cancelScrollInertia();
  window.scrollTo({ top, behavior: "instant" });
}

export function scrollToDocumentElement(target: HTMLElement) {
  if (activeController?.scrollToElement?.(target)) return;
  cancelScrollInertia();
  target.scrollIntoView({ block: "start", behavior: "instant" });
}
