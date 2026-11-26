
import type { SceneTransitionTarget } from "../scene-transition-motion";

export type SceneMappingRequest = {
  sourcePositions: Float32Array;
  targets: readonly SceneTransitionTarget[];
};

export type SceneMappingResponse =
  | {
      type: "mapped";
      targetToSource: Int32Array;
    }
  | {
      type: "error";
      message: string;
    };
