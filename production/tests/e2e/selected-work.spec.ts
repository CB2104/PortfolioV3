import { devices, expect, test } from "@playwright/test";

const videoPaths = {
  soky: "/projects/soky/selected-work/preview.webm",
  mojito: "/projects/mojito/selected-work/preview.mp4",
} as const;

test.describe("Selected Work on touch", () => {
  const { viewport, isMobile, hasTouch } = devices["Pixel 7"];
  test.use({ viewport, isMobile, hasTouch });

  test("keeps project facts visible and starts video on request", async ({ page }) => {
    await page.goto("/es#work");
    const work = page.locator("#work");
    const soky = work.getByRole("article", { name: "SOKY" });
    await expect(work.getByRole("article")).toHaveCount(2);
    const facts = soky.locator("dl:visible");
    await expect(facts.getByText("Aportación", { exact: true })).toBeVisible();
    await expect(facts.getByText("Estado del proyecto", { exact: true })).toBeVisible();

    const play = soky.getByRole("button", { name: "Reproducir vista previa de SOKY" });
    const video = soky.locator("video");
    await play.scrollIntoViewIfNeeded();
    await expect(soky.getByRole("img")).toBeVisible();
    await expect(video).not.toHaveAttribute("src");
    await play.click();
    await expect(video).toHaveAttribute("src", videoPaths.soky);
    await expect.poll(() => video.evaluate(el => (el as HTMLVideoElement).currentTime)).toBeGreaterThan(0);
    expect(await video.evaluate((el: HTMLVideoElement) => [el.videoWidth, el.videoHeight])).toEqual([1440, 810]);
    await soky.getByRole("button", { name: "Detener vista previa de SOKY" }).click();
    await expect(video).not.toHaveAttribute("src");
    await expect(soky.getByRole("img")).toHaveCSS("opacity", "1");
  });
});

test("desktop hover preserves the poster until playback and restores it on leave", async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#work");
  const card = page.locator("#work").getByRole("article", { name: "Mojito" });
  const poster = card.getByRole("img");
  const video = card.locator("video");
  let finishRequest = () => {};
  const waitForRelease = new Promise<void>(resolve => { finishRequest = resolve; });
  await page.route(`**${videoPaths.mojito}`, async route => {
    await waitForRelease;
    await route.continue();
  });

  await poster.scrollIntoViewIfNeeded();
  await expect.poll(() => poster.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1280);
  await expect(video).not.toHaveAttribute("src");
  await card.hover();
  try {
    await expect(video).toHaveAttribute("src", videoPaths.mojito);
    await expect(poster).toHaveCSS("opacity", "1");
  } finally {
    finishRequest();
  }
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0);
  await expect(poster).toHaveCSS("opacity", "0");
  await page.mouse.move(0, 0);
  await expect(video).not.toHaveAttribute("src");
  await expect(poster).toHaveCSS("opacity", "1");

  for (const [path, mime] of [[videoPaths.soky, "video/webm"], [videoPaths.mojito, "video/mp4"]]) {
    const partial = await request.get(path, { headers: { Range: "bytes=0-31" } });
    expect(partial.status()).toBe(206);
    expect(partial.headers()["content-type"]).toContain(mime);
  }
});

test("reduced motion avoids hover playback and failed previews can be retried from the keyboard", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(`**${videoPaths.soky}`, route => route.abort());
  await page.goto("/#work");
  const card = page.locator("#work").getByRole("article", { name: "SOKY" });
  const play = card.getByRole("button", { name: "Play preview of SOKY" });
  const poster = card.getByRole("img");
  const video = card.locator("video");
  await card.hover();
  await expect(poster).toHaveCSS("filter", "none");
  await expect(video).not.toHaveAttribute("src");
  await play.press("Enter");
  await expect(card.getByRole("status")).toHaveText("The SOKY preview could not be loaded.");
  await expect(poster).toHaveCSS("opacity", "1");
  await expect(play).toBeFocused();

  await page.unroute(`**${videoPaths.soky}`);
  await play.press("Enter");
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(video).not.toHaveAttribute("src");
});

for (const { home, projects, links } of [
  { home: "/", projects: "/projects", links: ["View SOKY case study", "View Mojito case study"] },
  { home: "/es", projects: "/es/projects", links: ["Ver caso de SOKY", "Ver caso de Mojito"] },
]) {
  test(`the two case links open from Selected Work at ${home}`, async ({ page, request }) => {
    test.setTimeout(60000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [index, slug] of ["soky", "mojito"].entries()) {
      await page.goto(`${home}#work`);
      const card = page.locator("#work").getByRole("article").nth(index);
      const link = card.getByRole("link", { name: links[index], exact: true });
      const path = `${projects}/${slug}`;
      await expect(card.getByRole("link")).toHaveCount(1);
      await expect(link).toHaveAttribute("href", path);
      expect((await request.get(path)).status()).toBe(200);
      if (index === 0) {
        await link.press("Enter");
      } else {
        const poster = card.getByRole("img");
        await poster.scrollIntoViewIfNeeded();
        const bounds = (await poster.boundingBox())!;
        await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
      }
      await expect(page).toHaveURL(url => url.pathname === path);
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
    }
  });
}

test("visual review at desktop, tablet and mobile widths", async ({ page }, testInfo) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const { label, width, height, home } of [
    { label: "desktop", width: 1440, height: 900, home: "/" },
    { label: "tablet", width: 768, height: 1024, home: "/" },
    { label: "mobile", width: 390, height: 844, home: "/es" },
    { label: "mobile-compact", width: 360, height: 800, home: "/es" },
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(`${home}#work`);
    await page.evaluate(() => document.fonts.ready);
    for (const name of ["SOKY", "Mojito"]) {
      const card = page.locator("#work").getByRole("article", { name });
      const poster = card.getByRole("img");
      await card.evaluate(element => {
        const screen = element.closest("[data-work-screen]")!;
        const header = document.querySelector("header")!;
        const top = scrollY + screen.getBoundingClientRect().top - header.getBoundingClientRect().bottom;
        scrollTo({ top, behavior: "instant" });
      });
      await expect.poll(() => poster.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1280);
      expect(await card.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      const heading = (await card.getByRole("heading").boundingBox())!;
      const frame = (await poster.boundingBox())!;
      expect(Math.abs(frame.width / frame.height - 16 / 9)).toBeLessThan(0.02);
      if (label === "desktop") {
        expect(name === "SOKY" ? frame.x < heading.x : frame.x > heading.x).toBe(true);
      } else {
        expect(frame.y + frame.height).toBeLessThan(heading.y);
      }
      await expect(card.getByRole("link")).toBeInViewport({ ratio: 1 });
      await page.screenshot({ path: testInfo.outputPath(`${label}-${name.toLowerCase()}.png`) });
    }
  }
});
