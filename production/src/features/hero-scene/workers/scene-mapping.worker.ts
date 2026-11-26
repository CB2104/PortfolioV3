import { createStableSceneMapping } from "../scene-transition-motion";

import type {
  SceneMappingRequest,
  SceneMappingResponse,
} from "./scene-mapping.types";

type MappingWorkerScope = {
  addEventListener(
    type: "message",
    listener: (event: MessageEvent<SceneMappingRequest>) => void,
  ): void;

  postMessage(message: SceneMappingResponse, transfer?: Transferable[]): void;
};

const scope = self as unknown as MappingWorkerScope;

scope.addEventListener("message", ({ data }) => {
  try {
    const targetToSource = createStableSceneMapping(
      data.sourcePositions,
      data.targets,
    );

    scope.postMessage(
      {
        type: "mapped",
        targetToSource,
      },
      [targetToSource.buffer as ArrayBuffer],
    );
  } catch (error: unknown) {
    scope.postMessage({
      type: "error",
      message: error instanceof Error ? error.message : String(error),
    });
  }
});
