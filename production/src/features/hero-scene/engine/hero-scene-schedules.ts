import {
  getTransitionSchedule,
  type SceneTransitionTarget,
} from "../scene-transition-motion";

export type SceneTransitionScheduleBuffers = {
  starts: Float32Array;
  ends: Float32Array;
  drifts: Float32Array;
  sides: Int8Array;
};

function createEmptyScheduleBuffers(
  pointCount: number,
): SceneTransitionScheduleBuffers {
  return {
    starts: new Float32Array(pointCount),
    ends: new Float32Array(pointCount),
    drifts: new Float32Array(pointCount),
    sides: new Int8Array(pointCount),
  };
}

export function createSceneOneSchedules(
  pointCount: number,
): SceneTransitionScheduleBuffers {
  const schedules = createEmptyScheduleBuffers(pointCount);

  for (let sourceIndex = 0; sourceIndex < pointCount; sourceIndex += 1) {
    const seed = Math.imul(sourceIndex + 1, 0x9e3779b1);

    const stableRandom = ((seed ^ (seed >>> 16)) >>> 0) / 0xffffffff;

    const schedule = getTransitionSchedule("person", stableRandom);

    schedules.starts[sourceIndex] = schedule.start;
    schedules.ends[sourceIndex] = schedule.end;
    schedules.drifts[sourceIndex] = schedule.drift;
    schedules.sides[sourceIndex] = schedule.side;
  }

  return schedules;
}

export function createSceneTargetSchedules(
  targetToSource: Int32Array,
  targets: readonly SceneTransitionTarget[],
  pointCount: number,
  deskFirst = false,
): SceneTransitionScheduleBuffers {
  const schedules = createEmptyScheduleBuffers(pointCount);
  const sourceHasTarget = new Uint8Array(pointCount);

  for (
    let targetIndex = 0;
    targetIndex < targetToSource.length;
    targetIndex += 1
  ) {
    const sourceIndex = targetToSource[targetIndex];
    const target = targets[targetIndex];

    const seed = Math.imul(sourceIndex + 1, 0x9e3779b1);

    const stableRandom = ((seed ^ (seed >>> 16)) >>> 0) / 0xffffffff;

    const group = deskFirst ? (target.group === "desk" ? "person" : "desk") : target.group;
    const schedule = getTransitionSchedule(group, stableRandom);

    schedules.starts[sourceIndex] = schedule.start;
    schedules.ends[sourceIndex] = schedule.end;
    schedules.drifts[sourceIndex] = schedule.drift;
    schedules.sides[sourceIndex] = schedule.side;

    sourceHasTarget[sourceIndex] = 1;
  }

  for (let sourceIndex = 0; sourceIndex < pointCount; sourceIndex += 1) {
    if (sourceHasTarget[sourceIndex]) continue;

    const seed = Math.imul(sourceIndex + 1, 0x85ebca6b);

    const stableRandom = ((seed ^ (seed >>> 13)) >>> 0) / 0xffffffff;

    const schedule = getTransitionSchedule("extra", stableRandom);

    schedules.starts[sourceIndex] = schedule.start;
    schedules.ends[sourceIndex] = schedule.end;
    schedules.drifts[sourceIndex] = schedule.drift;
    schedules.sides[sourceIndex] = schedule.side;
  }

  return schedules;
}

export function copySceneTransitionSchedules(
  source: SceneTransitionScheduleBuffers,
  destination: SceneTransitionScheduleBuffers,
): void {
  destination.starts.set(source.starts);
  destination.ends.set(source.ends);
  destination.drifts.set(source.drifts);
  destination.sides.set(source.sides);
}
