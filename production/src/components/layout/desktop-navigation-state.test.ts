import { describe, expect, it } from "vitest";
import { desktopMenuReducer, type DesktopMenuState } from "./desktop-navigation-state";

const initial: DesktopMenuState = { mode: "closed", destination: "/projects" };

describe("desktop navigation disclosure", () => {
  it("opens transiently by hover and closes after leaving", () => {
    const opened = desktopMenuReducer(initial, { type: "hover-open", destination: "/" });
    expect(opened).toEqual({ mode: "hover", destination: "/" });
    expect(desktopMenuReducer(opened, { type: "hover-close" }).mode).toBe("closed");
  });
  it("opens persistently by explicit click and closes on the next click", () => {
    const pinned = desktopMenuReducer(initial, { type: "toggle" });
    expect(pinned.mode).toBe("pinned");
    expect(desktopMenuReducer(pinned, { type: "hover-close" })).toBe(pinned);
    const selected = desktopMenuReducer(pinned, { type: "hover-open", destination: "/es/projects" });
    expect(selected).toEqual({ mode: "pinned", destination: "/es/projects" });
    expect(desktopMenuReducer(selected, { type: "toggle" }).mode).toBe("closed");
  });
  it("click on a hover-expanded disclosure collapses it", () => {
    const opened = desktopMenuReducer(initial, { type: "hover-open" });
    expect(desktopMenuReducer(opened, { type: "toggle" }).mode).toBe("closed");
  });
  it("switching previews does not reopen or change the disclosure mode", () => {
    for (const mode of ["closed", "hover", "pinned"] as const) {
      const state = { ...initial, mode };
      expect(desktopMenuReducer(state, { type: "select", destination: "/es" })).toEqual({ mode, destination: "/es" });
    }
  });
  it("dismisses every open mode without losing the selected destination", () => {
    for (const mode of ["hover", "pinned"] as const) {
      expect(desktopMenuReducer({ ...initial, mode }, { type: "close" })).toEqual(initial);
    }
    expect(desktopMenuReducer(initial, { type: "close" })).toBe(initial);
  });
});
