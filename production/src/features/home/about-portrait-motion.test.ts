import { describe, expect, it } from "vitest";
import {
  PORTRAIT_POSES,
  getPortraitScrollFrame,
  getPortraitTransitionFrame,
  getPointerStrength,
} from "./about-portrait-motion";

describe("About portrait choreography", () => {
  it("settles into three distinct poses without a transient displacement", () => {
    [0.16, 0.5, 0.85].forEach((progress, index) => {
      const frame = getPortraitScrollFrame(progress);
      expect(frame.pose).toEqual(PORTRAIT_POSES[index]);
      expect(frame.effects.map(effect => effect.weight)).toEqual([0, 0, 0]);
    });
    expect(new Set(PORTRAIT_POSES.map(pose => pose.yaw)).size).toBe(3);
  });

  it("scrubs through each gesture deterministically with bounded yaw", () => {
    const intention = getPortraitScrollFrame(0.34);
    const practice = getPortraitScrollFrame(0.66);
    expect(intention.effects.map(effect => effect.weight)).toEqual([0, 1, 0]);
    expect(practice.effects.map(effect => effect.weight)).toEqual([0, 0, 1]);
    expect(getPortraitScrollFrame(0.34)).toEqual(intention);
    for (let step = 0; step <= 100; step++) {
      expect(Math.abs(getPortraitScrollFrame(step / 100).pose.yaw)).toBeLessThanOrEqual(4);
    }
  });

  it("takes a direct, interruptible route from the displayed frame to the destination", () => {
    const source = getPortraitScrollFrame(0.34);
    const halfway = getPortraitTransitionFrame(source, 2, 0.5);
    expect(getPortraitTransitionFrame(source, 2, 0)).toBe(source);
    expect(halfway.effects[1].weight).toBe(0);
    expect(halfway.effects[2].weight).toBe(1);
    expect(getPortraitTransitionFrame(source, 2, 1)).toEqual(getPortraitScrollFrame(0.85));
  });

  it("starts the Origin gesture from a clean frontal pose and returns to it", () => {
    const source = getPortraitScrollFrame(0);
    const entrance = getPortraitTransitionFrame(source, 0, 0.5);
    expect(entrance.pose).toEqual(source.pose);
    expect(entrance.effects[0].weight).toBe(1);
    expect(getPortraitTransitionFrame(source, 0, 1)).toEqual(source);
  });

  it("returns the pointer displacement to an exact zero after a small recoil", () => {
    expect(getPointerStrength(0)).toBe(0);
    expect(getPointerStrength(150)).toBe(1);
    expect(getPointerStrength(720)).toBeLessThan(0);
    expect(getPointerStrength(1100)).toBe(0);
  });
});
