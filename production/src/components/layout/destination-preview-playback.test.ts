import { describe, expect, it } from "vitest";
import { getDestinationPreviewKey } from "./destination-preview-playback";

describe("destination preview routing", () => {
  it.each([["/", "home-en"], ["/es", "home-es"], ["/projects", "projects-en"], ["/es/projects", "projects-es"]])("maps %s to %s", (href, key) => {
    expect(getDestinationPreviewKey(href)).toBe(key);
  });
  it.each(["/contact", "#work", "/projects/example", "/es#about", "https://example.com"])("does not guess an asset for %s", (href) => {
    expect(getDestinationPreviewKey(href)).toBeUndefined();
  });
});
