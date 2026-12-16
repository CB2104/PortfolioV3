import { expect, test, type Page } from "@playwright/test";

const videoPath = "/about/portrait-dot-matrix-v1.mp4";
const portrait = (page: Page) => page.locator("#about [data-about-portrait]");
const video = (page: Page) => portrait(page).locator("video");
const chapter = (page: Page, id: string) => page.locator(`#about [data-about-chapter="${id}"] button`);

async function openAbout(page: Page, path: string) {
  await page.goto(path);
  await page.addStyleTag({ content: "nextjs-portal{display:none}" });
  await portrait(page).scrollIntoViewIfNeeded();
}

for (const path of ["/#about", "/es#about"]) {
  test(`plays the default About portrait at the selected chapter on ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openAbout(page, path);
    await expect(video(page)).toBeVisible({ timeout: 20000 });
    await expect(video(page)).toHaveAttribute("src", videoPath);
    for (const [id, time] of [["intention", 4], ["practice", 7.375], ["origin", 0.625]] as const) {
      await chapter(page, id).press("Enter");
      await expect(chapter(page, id)).toHaveAttribute("aria-expanded", "true");
      await expect.poll(() => video(page).evaluate((element: HTMLVideoElement, target) => {
        return element.paused && !element.seeking && Math.abs(element.currentTime - target) < 1 / 24;
      }, time)).toBe(true);
    }
  });
}

test("serves the public MP4 with byte ranges", async ({ request }) => {
  const response = await request.get(videoPath, { headers: { Range: "bytes=0-31" } });
  expect(response.status()).toBe(206);
  expect(response.headers()["content-type"]).toContain("video/mp4");
  expect(response.headers()["content-range"]).toMatch(/^bytes 0-31\/\d+$/);
  expect((await response.body()).length).toBe(32);
});

test("scrubs the About portrait forward and backward", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openAbout(page, "/#about");
  const panel = page.locator('#about [data-story-pinned="true"]');
  await expect(panel).toBeVisible({ timeout: 20000 });
  await expect(video(page)).toBeVisible({ timeout: 20000 });
  const practice = chapter(page, "practice");
  await practice.click();
  await expect(practice).toHaveAttribute("aria-expanded", "true");
  const readTime = () => video(page).evaluate((element: HTMLVideoElement) => element.currentTime);
  await expect.poll(readTime).toBeGreaterThan(7);
  await expect.poll(() => panel.locator("[data-about-body]").evaluateAll((bodies) =>
    bodies.some((body) => body.getAnimations().some((animation) => animation.playState === "running")),
  )).toBe(false);
  await page.evaluate(() => window.scrollBy({ top: -480, behavior: "instant" }));
  await expect.poll(readTime).toBeLessThan(6);
  await page.evaluate(() => window.scrollBy({ top: 480, behavior: "instant" }));
  await expect.poll(readTime).toBeGreaterThan(7);
});

test("keeps the About poster when motion is reduced or the video fails", async ({ page, browserName }) => {
  let requests = 0;
  if (browserName !== "webkit") {
    await page.route(`**${videoPath}`, (route) => {
      requests++;
      return route.abort();
    });
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openAbout(page, "/es#about");
  const poster = portrait(page).locator("img");
  await expect(poster).toHaveAttribute("src", "/about/portrait-dot-matrix-v1.png");
  await expect(poster).toBeVisible();
  await expect.poll(() => poster.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  await expect(video(page)).toHaveCount(0);
  expect(requests).toBe(0);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await portrait(page).scrollIntoViewIfNeeded();
  if (browserName === "webkit") {
    // The Windows WebKit media process can bypass Playwright request interception.
    await expect(video(page)).toHaveAttribute("src", videoPath, { timeout: 20000 });
    await video(page).evaluate((element: HTMLVideoElement) => {
      element.src = "/about/unavailable-video.mp4";
      element.load();
    });
    await expect.poll(() => video(page).evaluate((element: HTMLVideoElement) => element.error?.code)).toBeTruthy();
  } else {
    await expect.poll(() => requests, { timeout: 20000 }).toBeGreaterThan(0);
  }
  await expect(video(page)).toBeHidden();
  await expect(poster).toBeVisible();
});
