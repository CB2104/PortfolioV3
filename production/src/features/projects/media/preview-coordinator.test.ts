import { describe, expect, it, vi } from "vitest";
import { createPreviewCoordinator } from "./preview-coordinator";

describe("preview coordinator", () => {
  it("stops the previous owner before another hover starts", () => {
    const coordinator = createPreviewCoordinator();
    const first = vi.fn(() => coordinator.release(first));
    const second = vi.fn(() => coordinator.release(second));
    expect(coordinator.claim(first, "hover")).toBe(true);
    expect(coordinator.claim(second, "hover")).toBe(true);
    expect(first).toHaveBeenCalledOnce();
    expect(second).not.toHaveBeenCalled();
  });
  it("does not allow hover to interrupt manual playback", () => {
    const coordinator = createPreviewCoordinator();
    const manual = vi.fn();
    const hover = vi.fn();
    coordinator.claim(manual, "manual");
    expect(coordinator.claim(hover, "hover")).toBe(false);
    expect(manual).not.toHaveBeenCalled();
  });
  it("allows manual playback to replace manual playback", () => {
    const coordinator = createPreviewCoordinator();
    const first = vi.fn(() => coordinator.release(first));
    const second = vi.fn();
    coordinator.claim(first, "manual");
    expect(coordinator.claim(second, "manual")).toBe(true);
    expect(first).toHaveBeenCalledOnce();
    expect(coordinator.claim(vi.fn(), "hover")).toBe(false);
  });
  it("ignores a release from a stale owner", () => {
    const coordinator = createPreviewCoordinator();
    const old = vi.fn();
    const current = vi.fn();
    coordinator.claim(old, "hover");
    coordinator.claim(current, "manual");
    coordinator.release(old);
    expect(coordinator.claim(vi.fn(), "hover")).toBe(false);
    coordinator.release(current);
    expect(coordinator.claim(vi.fn(), "hover")).toBe(true);
  });
});
