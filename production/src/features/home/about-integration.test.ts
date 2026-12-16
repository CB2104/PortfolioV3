import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Source wiring guard: helper unit tests alone cannot detect a reverted component.
// Browser QA is still required to verify the actual interaction and rendering.
const section = readFileSync(new URL("./AboutSection.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("./AboutSection.module.css", import.meta.url), "utf8");

describe("About integration regression guard", () => {
  it("keeps animated chapter navigation connected to the shared progress and scroll adapter", () => {
    expect(section).toMatch(/getAboutNavigationPlan\(progressRef\.current,/);
    expect(section).toMatch(/getAboutNavigationProgress\(plan, fraction\)/);
    expect(section).toMatch(/jumpToDocumentScroll\(top\)/);
    expect(section).toMatch(/navigation = gsap\.to\(clock,/);
  });
  it("keeps the anatomical connectors connected to narrative progress", () => {
    expect(section).toMatch(/getAboutAnnotationFrame\(amount\)/);
    expect(section).toMatch(/data-about-connectors=/);
    expect(css).toMatch(/\.annotationConnector\[data-geometry-ready\]/);
  });
  it("mounts the resume link and retains its preview styles", () => {
    expect(section).toMatch(/<AboutResumeLink\b/);
    expect(css).toMatch(/\.resumePrimary[^\n]*:hover[^\n]*\.resumePreview/);
  });
  it("mounts the editorial aperture and retains its mask styles", () => {
    expect(section).toMatch(/return mountAboutEntrance\(/);
    expect(section).toMatch(/className=\{styles\.aperture\}/);
    expect(css).toMatch(/\.panel\[data-about-aperture\]/);
  });
});
