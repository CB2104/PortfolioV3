import { describe, expect, it } from "vitest";
import { createAboutVideoScrubber } from "./about-video-scrubber";
import { aboutVideoTime } from "./about-video-motion";

class FakeVideo extends EventTarget {
  duration = 8;
  readyState = 0;
  seeking = false;
  private time = 0;
  writes: number[] = [];
  rejectSeek = false;
  get currentTime() { return this.time; }
  set currentTime(value: number) {
    if (this.rejectSeek) throw new Error("seek failed");
    this.writes.push(value);
    this.time = value;
    this.seeking = true;
  }
  finish() {
    this.seeking = false;
    this.readyState = 2;
    this.dispatchEvent(new Event("seeked"));
  }
}
function fixture() {
  const video = new FakeVideo();
  const ready: boolean[] = [];
  let next = 0;
  const callbacks = new Map<number, FrameRequestCallback>();
  const controller = createAboutVideoScrubber(video, value => ready.push(value), {
    request(callback) { callbacks.set(++next, callback); return next; },
    cancel(id) { callbacks.delete(id); },
  });
  function tick() {
    const pending = [...callbacks.values()];
    callbacks.clear();
    pending.forEach(callback => callback(0));
  }
  return { video, ready, controller, callbacks, tick };
}

describe("About video scrubber", () => {
  it("waits for metadata and coalesces progress to the latest target", () => {
    const { video, controller, tick, callbacks } = fixture();
    controller.setActive(true);
    controller.setProgress(.16);
    controller.setProgress(.50);
    tick();
    expect(video.writes).toEqual([]);
    video.readyState = 1;
    video.dispatchEvent(new Event("loadedmetadata"));
    expect(callbacks.size).toBe(1);
    tick();
    expect(video.writes).toEqual([aboutVideoTime(.50)]);
  });
  it("keeps one seek in flight and reveals a decoded frame during continuous progress", () => {
    const { video, controller, ready, tick } = fixture();
    video.readyState = 1;
    controller.setActive(true);
    controller.setProgress(.16);
    tick();
    controller.setProgress(.50);
    controller.setProgress(.85);
    tick();
    expect(video.writes).toEqual([aboutVideoTime(.16)]);
    video.finish();
    tick();
    expect(ready).toEqual([true]);
    tick();
    expect(video.writes).toEqual([aboutVideoTime(.16), aboutVideoTime(.85)]);
    video.finish();
    tick();
    expect(ready).toEqual([true]);
  });
  it("suspends distant or hidden work, then resumes with the newest reverse destination", () => {
    const { video, controller, callbacks, tick } = fixture();
    video.readyState = 2;
    controller.setActive(true);
    controller.setProgress(.85);
    tick();
    controller.setActive(false);
    controller.setProgress(.50);
    controller.setProgress(.16);
    video.finish();
    expect(callbacks.size).toBe(0);
    controller.setActive(true);
    tick();
    tick();
    expect(video.writes).toEqual([aboutVideoTime(.85), aboutVideoTime(.16)]);
  });
  it("uses the loaded first frame and does not start a redundant seek", () => {
    const { video, controller, ready, tick, callbacks } = fixture();
    controller.setActive(true);
    video.readyState = 2;
    video.dispatchEvent(new Event("loadeddata"));
    tick(); tick();
    expect(ready).toEqual([true]);
    expect(video.writes).toEqual([]);
    expect(callbacks.size).toBe(0);
  });
  it("bounds the seek to the actual media duration", () => {
    const { video, controller, tick } = fixture();
    video.readyState = 1;
    video.duration = 4;
    controller.setActive(true);
    controller.setProgress(1);
    tick();
    expect(video.writes).toEqual([4 - 1 / 120]);
  });
  it("falls back once on media or seek failure and cancels pending work", () => {
    const { video, controller, ready, tick, callbacks } = fixture();
    video.readyState = 1;
    video.rejectSeek = true;
    controller.setActive(true);
    controller.setProgress(.5);
    tick();
    video.dispatchEvent(new Event("error"));
    controller.setProgress(.85);
    expect(ready).toEqual([false]);
    expect(callbacks.size).toBe(0);
  });
  it("disposes pending frames and media listeners idempotently", () => {
    const { video, controller, ready, tick, callbacks } = fixture();
    controller.setActive(true);
    controller.setProgress(.85);
    controller.dispose();
    controller.dispose();
    video.readyState = 2;
    video.dispatchEvent(new Event("loadeddata"));
    video.dispatchEvent(new Event("error"));
    controller.setActive(true);
    tick();
    expect(ready).toEqual([]);
    expect(video.writes).toEqual([]);
    expect(callbacks.size).toBe(0);
  });
});
