"""Generate real navigation media from a running PortfolioV3, not mockups.
Run from any directory. Requires Python playwright + Pillow; FFmpeg for --animated.
"""
import argparse
import hashlib
import io
import json
import math
from pathlib import Path
import shutil
import subprocess
import tempfile
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public" / "navigation-previews"
MANIFEST = ROOT / "src/components/layout/destination-preview-assets.ts"
ROUTES = {
    "home-en": ("/", "#hero-title"), "home-es": ("/es", "#hero-title"),
    "projects-en": ("/projects", "#archive-title"), "projects-es": ("/es/projects", "#archive-title"),
}
SIZE = (768, 480)
FPS = 15
FRAME_COUNT = 36
MAX_VIDEO_BYTES = 300_000


def capture_frame(page):
    return Image.open(io.BytesIO(page.screenshot(type="png", animations="allow"))).convert("RGB").resize(SIZE, Image.Resampling.LANCZOS)


def publish(path, key, suffix):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()[:12]
    filename = f"{key}-{digest}.{suffix}"
    shutil.copyfile(path, OUTPUT / filename)
    return f"/navigation-previews/{filename}"


def encode_video(folder):
    video = folder / "preview.webm"
    for crf in (34, 40, 46):
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-framerate", str(FPS),
                        "-i", str(folder / "%03d.png"), "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", str(crf),
                        "-pix_fmt", "yuv420p", "-an", str(video)], check=True)
        if video.stat().st_size <= MAX_VIDEO_BYTES:
            return video
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://localhost:3000")
    parser.add_argument("--animated", action="store_true", help="Generate a short, one-shot WebM scroll sequence as well as WebP posters")
    args = parser.parse_args()
    base = args.base_url.rstrip("/")
    if urlsplit(base).scheme not in ("http", "https") or urlsplit(base).path:
        parser.error("Use an HTTP(S) origin without a path.")
    if args.animated and not shutil.which("ffmpeg"):
        parser.error("FFmpeg is required for --animated; omit the flag for posters only.")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    assets = {}
    with sync_playwright() as playwright, tempfile.TemporaryDirectory(prefix="portfolio-nav-") as temp:
        browser = playwright.chromium.launch()
        for key, (route, headline) in ROUTES.items():
            folder = Path(temp) / key
            folder.mkdir()
            context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1, reduced_motion="no-preference")
            # Set preference before hydration in this temporary browser context only.
            context.add_init_script("localStorage.setItem('portfolio-motion-preference', 'full');")
            try:
                page = context.new_page()
                response = page.goto(base + route, wait_until="domcontentloaded", timeout=60_000)
                if not response or not response.ok or urlsplit(page.url).path != route:
                    raise RuntimeError(f"Unexpected response or redirect for {route}: {page.url}")
                page.locator(headline).wait_for(state="visible", timeout=45_000)
                page.evaluate("document.fonts.ready")
                # Require the main content to be the topmost surface, not the preloader.
                page.wait_for_function("""() => {
                  const target = document.elementFromPoint(innerWidth * .65, innerHeight * .45);
                  return !!target?.closest('main');
                }""", timeout=45_000)
                page.mouse.move(1400, 880)
                page.evaluate("window.scrollTo({top:0, behavior:'instant'})")
                page.wait_for_timeout(1200)
                poster = folder / "poster.webp"
                capture_frame(page).save(poster, "WEBP", quality=82, method=6)
                asset = {"poster": publish(poster, key, "webp")}
                if args.animated:
                    # Real screenshots sampled at controlled scroll positions, not a real-time recording.
                    max_scroll = page.evaluate("document.scrollingElement.scrollHeight - innerHeight")
                    distance = min(max_scroll, 540 if key.startswith("home") else 800)
                    for i in range(FRAME_COUNT):
                        t = max(0, min(1, (i - 5) / (FRAME_COUNT - 10)))
                        eased = (1 - math.cos(math.pi * t)) / 2
                        page.evaluate("y => window.scrollTo({top:y, behavior:'instant'})", round(distance * eased))
                        page.wait_for_timeout(67)
                        capture_frame(page).save(folder / f"{i:03d}.png")
                    video = encode_video(folder)
                    if video:
                        asset["video"] = publish(video, key, "webm")
                    else:
                        print(f"{key}: video exceeds 300 KB; using poster only.")
                assets[key] = asset
                print(f"{key}: {asset}")
            finally:
                context.close()
        browser.close()
    # Replace the manifest only after all four routes were captured successfully.
    header = '''// Generated by scripts/navigation/capture-destination-previews.py.
export type DestinationPreviewKey = "home-en" | "home-es" | "projects-en" | "projects-es";
export type DestinationPreviewAsset = { poster: string; video?: string };
export const destinationPreviewAssets: Partial<Record<DestinationPreviewKey, DestinationPreviewAsset>> = '''
    temp_manifest = MANIFEST.with_suffix(".tmp")
    temp_manifest.write_text(header + json.dumps(assets, indent=2) + ";\n", encoding="utf-8")
    temp_manifest.replace(MANIFEST)
    print("Manifest generated. Review all media before committing; previous hashed files were not deleted.")


if __name__ == "__main__":
    main()
