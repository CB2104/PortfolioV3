import { describe, expect, it } from "vitest";
import { aboutVideoTime } from "./about-video-motion";
describe("About video timing", () => {
  it("maps poses and turn midpoints", () => {
    const anchors = [[0,0],[.16,.625],[.30,29/24],[.38,80/24],[.50,4],[.62,111/24],[.70,162/24],[.85,7.375],[1,191/24]];
    for (const [progress, time] of anchors) expect(aboutVideoTime(progress)).toBeCloseTo(time);
    expect(aboutVideoTime(.34)).toBeCloseTo((29/24 + 80/24)/2);
    expect(aboutVideoTime(.66)).toBeCloseTo((111/24 + 162/24)/2);
  });
  it("clamps and responds deterministically to reversals and rapid selections", () => {
    expect(aboutVideoTime(-1)).toBe(0);
    expect(aboutVideoTime(NaN)).toBe(0);
    expect(aboutVideoTime(2)).toBe(191/24);
    const times = [.85, .16, .5, .16].map(aboutVideoTime);
    expect(times[3]).toBe(times[1]);
    expect(times.at(-1)).toBe(.625);
  });
});
