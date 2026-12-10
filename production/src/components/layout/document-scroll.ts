/** The browser remains the scroll owner for exact/programmatic destinations.
 * A wheel-smoothing adapter can cancel inertia without changing those destinations.
 */
export type ScrollInertiaController = {
  cancelInertia: () => void;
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
