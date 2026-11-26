import type { SceneTransitionTarget } from "../scene-transition-motion";

import type {
  SceneMappingRequest,
  SceneMappingResponse,
} from "./scene-mapping.types";

export function mapSceneInWorker(
  sourcePositions: Float32Array,
  targets: readonly SceneTransitionTarget[],
  signal: AbortSignal,
): Promise<Int32Array> {
  return new Promise<Int32Array>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Mapeo cancelado", "AbortError"));
      return;
    }

    const worker = new Worker(
      new URL("./scene-mapping.worker.ts", import.meta.url),
      { type: "module" },
    );

    // Conservamos intactos los buffers que usa Three.js.
    const sourceCopy = new Float32Array(sourcePositions);

    let settled = false;

    function cleanup(): void {
      signal.removeEventListener("abort", handleAbort);
      worker.removeEventListener("message", handleMessage);
      worker.removeEventListener("error", handleError);
      worker.removeEventListener("messageerror", handleMessageError);

      worker.terminate();
    }

    function settle(action: () => void): void {
      if (settled) return;

      settled = true;
      cleanup();
      action();
    }

    function handleAbort(): void {
      settle(() => {
        reject(new DOMException("Mapeo cancelado", "AbortError"));
      });
    }

    function handleMessage(event: MessageEvent<SceneMappingResponse>): void {
      settle(() => {
        if (event.data.type === "mapped") {
          resolve(event.data.targetToSource);
          return;
        }

        reject(new Error(event.data.message));
      });
    }

    function handleError(event: ErrorEvent): void {
      settle(() => {
        reject(new Error(event.message || "Error en el Worker del Hero"));
      });
    }

    function handleMessageError(): void {
      settle(() => {
        reject(new Error("No se pudo leer la respuesta del Worker"));
      });
    }

    worker.addEventListener("message", handleMessage);
    worker.addEventListener("error", handleError);
    worker.addEventListener("messageerror", handleMessageError);

    signal.addEventListener("abort", handleAbort, {
      once: true,
    });

    const request: SceneMappingRequest = {
      sourcePositions: sourceCopy,
      targets,
    };

    try {
      worker.postMessage(request, [sourceCopy.buffer]);
    } catch (error: unknown) {
      settle(() => reject(error));
    }
  });
}
