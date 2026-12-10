export type AboutBustPreviewMode = "fixture" | "blender" | "photo-tone";

export function getAboutBustPreviewMode(): AboutBustPreviewMode | null {
  if (process.env.NODE_ENV !== "development") return null;
  const mode = new URLSearchParams(window.location.search).get("about3d");
  return mode === "fixture" || mode === "blender" || mode === "photo-tone" ? mode : null;
}

export function isAboutScreenGridRequested(): boolean {
  return process.env.NODE_ENV === "development" &&
    new URLSearchParams(window.location.search).get("aboutGrid") === "screen";
}
