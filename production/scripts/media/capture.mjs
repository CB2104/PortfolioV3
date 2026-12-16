import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { applyCaptureProfile } from "./capture-profile.mjs";

import { captureSoky } from './soky-journey.mjs';

const [slug, url, ...options] = process.argv.slice(2);
if (!slug || !url || !/^[a-z0-9-]+$/.test(slug) || options.some(option => option !== "--cursor") || options.length > 1) {
  throw new Error("Usage: node capture.mjs <slug> <url> [--cursor]");
}
const target = new URL(url);
if (!["http:", "https:"].includes(target.protocol)) throw new Error("Unsupported URL protocol");
const output = join("artifacts", "media", slug, new Date().toISOString().replace(/[:.]/g, "-"));
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    reducedMotion: "no-preference",
    recordVideo: { dir: output, size: { width: 1280, height: 720 } },
  });
  try {
    await applyCaptureProfile(context, { cursor: options.includes("--cursor") });
    const page = await context.newPage();
    const video = page.video();
    const startedAt = performance.now();
    const cues = {};
    const cursor = options.includes("--cursor");
    const poster = () => page.screenshot({ path: join(output, "poster.png") });
    if (slug === "soky") {
      await captureSoky({
        page, context, target, cursor, poster,
        mark: (name) => { cues[name] = Number(((performance.now() - startedAt) / 1000).toFixed(3)); },
      });
      await writeFile(join(output, "cues.json"), JSON.stringify(cues, null, 2) + "\n");
    } else {
      const response = await page.goto(target.href, { waitUntil: "domcontentloaded", timeout: 30_000 });
      if (!response || response.status() >= 400) throw new Error("Deployment unavailable");
      await page.waitForTimeout(1800);
      if (cursor) await page.mouse.move(960, 360);
      await poster();
      for (let index = 0; index < 4; index++) {
        await page.evaluate(() => window.scrollBy({ top: Math.round(innerHeight * 0.55), behavior: "smooth" }));
        await page.waitForTimeout(1400);
      }
      await page.waitForTimeout(1200);
    }
    await context.close();
    if (!video) throw new Error("Recording unavailable");
    await video.saveAs(join(output, "raw.webm"));
    await video.delete();
    console.log(`Capture completed: ${output}`);
  } finally {
    await context.close();
  }
} finally {
  await browser.close();
}
