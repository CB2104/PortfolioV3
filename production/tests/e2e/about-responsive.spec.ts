import { expect, test, type Page } from "@playwright/test";

const panel = (page: Page) => page.locator('#about [data-story-ready="true"]');
const portrait = (page: Page) => page.locator("#about [data-about-portrait]");
const chapter = (page: Page, id: string) => page.locator(`#about [data-about-chapter="${id}"] button`);
const landscape = { width: 844, height: 390 };

declare global {
  interface Window {
    aboutTouchStrength: { last: number; peak: number };
  }
}

async function openAbout(page: Page, path: string) {
  await page.goto(`${path}#about`);
  await page.addStyleTag({ content: "nextjs-portal{display:none}" });
  await portrait(page).scrollIntoViewIfNeeded();
}

async function setCssViewport(page: Page, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport);
  // On Windows, WebKit can report a CSS viewport smaller than its requested size at non-100% OS scaling.
  const cssViewport = await page.evaluate(() => ({
    width: visualViewport?.width ?? innerWidth,
    height: visualViewport?.height ?? innerHeight,
  }));
  if (Math.abs(cssViewport.width - viewport.width) <= 1 && Math.abs(cssViewport.height - viewport.height) <= 1) return;
  await page.setViewportSize({
    width: Math.round(viewport.width * (viewport.width / cssViewport.width)),
    height: Math.round(viewport.height * (viewport.height / cssViewport.height)),
  });
}

test.describe("touch About", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("loads the particle portrait in vertical and retains the current chapter when rotating", async ({ page }) => {
    const media: string[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.pathname.startsWith("/about/")) media.push(url.pathname);
    });
    await openAbout(page, "/es");
    await expect(portrait(page).locator('canvas[data-ready="true"]')).toBeVisible({ timeout: 20000 });
    expect(media).toContain("/about/portrait-volume.json");
    expect(media).not.toContain("/about/portrait-dot-matrix-v1.mp4");

    await chapter(page, "intention").tap();
    await expect(chapter(page, "intention")).toHaveAttribute("aria-expanded", "true");
    await page.setViewportSize(landscape);
    await expect(portrait(page).locator('video[data-ready="true"]')).toBeVisible({ timeout: 20000 });
    await expect(portrait(page).locator("canvas")).toHaveCount(0);
    await expect.poll(() => portrait(page).locator("video").evaluate((video: HTMLVideoElement) => video.currentTime)).toBeCloseTo(4, 1);

    await chapter(page, "practice").tap();
    await expect(chapter(page, "practice")).toHaveAttribute("aria-expanded", "true");
    await page.setViewportSize({ width: 360, height: 800 });
    await expect(portrait(page).locator('canvas[data-ready="true"]')).toBeVisible({ timeout: 20000 });
    await expect(portrait(page).locator("video")).toHaveCount(0);
    await expect(chapter(page, "practice")).toHaveAttribute("aria-expanded", "true");
  });

  test("a released tap disperses the particles and native drag and pinch are preserved", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "Real multi-touch dispatch uses Chromium CDP");
    await page.addInitScript(() => {
      window.aboutTouchStrength = { last: 0, peak: 0 };
      const uniforms = new WeakSet<WebGLUniformLocation>();
      const prototype = WebGL2RenderingContext.prototype;
      const getLocation = prototype.getUniformLocation;
      const setFloat = prototype.uniform1f;
      prototype.getUniformLocation = function (program, name) {
        const location = getLocation.call(this, program, name);
        if (location && name === "pointerStrength" && this.canvas instanceof HTMLCanvasElement && this.canvas.closest("[data-about-portrait]")) {
          uniforms.add(location);
        }
        return location;
      };
      prototype.uniform1f = function (location, value) {
        if (location && uniforms.has(location)) {
          const sample = window.aboutTouchStrength;
          sample.last = value;
          sample.peak = Math.max(sample.peak, Math.abs(value));
        }
        setFloat.call(this, location, value);
      };
    });
    await openAbout(page, "/");
    await expect(portrait(page).locator('canvas[data-ready="true"]')).toBeVisible({ timeout: 20000 });
    const client = await context.newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: { x: number; y: number; id: number }[]) =>
      client.send("Input.dispatchTouchEvent", { type, touchPoints });
    const center = async () => {
      const bounds = (await portrait(page).boundingBox())!;
      return { x: Math.round(bounds.x + bounds.width / 2), y: Math.round(bounds.y + bounds.height / 2) };
    };
    const { x, y } = await center();
    const peak = () => page.evaluate(() => window.aboutTouchStrength.peak);
    await touch("touchStart", [{ x, y, id: 0 }]);
    expect(await peak()).toBe(0);
    await touch("touchEnd", []);
    await expect.poll(peak).toBeGreaterThan(0.2);
    await expect.poll(() => page.evaluate(() => window.aboutTouchStrength.last)).toBe(0);
    await page.evaluate(() => { window.aboutTouchStrength.peak = 0; });

    const before = await page.evaluate(() => window.scrollY);
    await touch("touchStart", [{ x, y, id: 0 }]);
    for (let step = 1; step <= 8; step++) await touch("touchMove", [{ x, y: y - step * 15, id: 0 }]);
    await touch("touchEnd", []);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 25);
    expect(await peak()).toBe(0);

    await portrait(page).scrollIntoViewIfNeeded();
    const origin = await center();
    const pair = (radius: number) => [
      { x: origin.x - radius, y: origin.y, id: 0 }, { x: origin.x + radius, y: origin.y, id: 1 },
    ];
    await touch("touchStart", pair(32));
    for (let radius = 37; radius <= 102; radius += 5) await touch("touchMove", pair(radius));
    await touch("touchEnd", []);
    await expect.poll(() => page.evaluate(() => visualViewport?.scale ?? 1)).toBeGreaterThan(1.15);
    expect(await peak()).toBe(0);
  });

  test("mobile keeps the poster with reduced motion or an unavailable particle asset", async ({ page }) => {
    let loads = 0;
    await page.route("**/about/portrait-volume.json", (route) => { loads++; return route.abort(); });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAbout(page, "/es");
    await expect(chapter(page, "origin")).toBeVisible();
    await expect(portrait(page).locator("canvas, video")).toHaveCount(0);
    expect(loads).toBe(0);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect.poll(() => loads, { timeout: 20000 }).toBeGreaterThan(0);
    await expect(portrait(page).locator("img")).toBeVisible();
    await expect(portrait(page).locator("canvas")).toBeHidden();
    await expect(portrait(page).locator("video")).toHaveCount(0);
  });
});

async function expectParagraphReachable(body: ReturnType<Page["locator"]>) {
  await expect(body).toBeVisible();
  await body.evaluate((element) => {
    const top = element.getBoundingClientRect().top;
    const sticky = document.querySelector("body header")?.getBoundingClientRect().bottom ?? 0;
    window.scrollBy({ top: top - Math.max(0, sticky) - 2, behavior: "instant" });
  });
  await expect.poll(() => body.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return rect.top >= -1 && rect.top < innerHeight && rect.height > 0;
  })).toBe(true);

  await body.evaluate((element) => element.scrollIntoView({ block: "end", behavior: "instant" }));
  await expect.poll(() => body.evaluate((element) => {
    const { bottom } = element.getBoundingClientRect();
    return bottom > 0 && bottom <= innerHeight + 1;
  })).toBe(true);
}

test.describe("horizontal About layout", () => {
  test.use({ hasTouch: true });

  for (const viewport of [landscape, { width: 932, height: 430 }]) {
    for (const path of ["/es", "/"]) test(`fits the ${path} About at ${viewport.width}×${viewport.height}`, async ({ page, browserName }) => {
      await setCssViewport(page, viewport);
      await openAbout(page, path);
      const cssViewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
      expect(Math.abs(cssViewport.width - viewport.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(cssViewport.height - viewport.height)).toBeLessThanOrEqual(1);
      const compactScrollFallback = viewport.height === 390 && !(await panel(page).getAttribute("data-story-pinned"));
      if (compactScrollFallback) {
        for (const id of ["intention", "practice", "origin"]) {
          const control = chapter(page, id);
          if (browserName === "webkit") await control.press("Enter");
          else await control.tap();
          await expect(control).toHaveAttribute("aria-expanded", "true");
          await expectParagraphReachable(panel(page).locator(`#about-story-${id}[aria-hidden="false"]`));
        }
        const contact = panel(page).locator('footer a[href="#contact"]');
        await contact.scrollIntoViewIfNeeded();
        await expect(contact).toBeInViewport();
        return;
      }
      await expect(panel(page)).toHaveAttribute("data-story-pinned", "true", { timeout: 20000 });
      await expect.poll(() => panel(page).evaluate((element) => element.getBoundingClientRect().bottom - innerHeight)).toBeLessThanOrEqual(1);
      for (const id of ["intention", "practice", "origin"]) {
        const control = chapter(page, id);
        // Calibrated WebKit windows can misreport Playwright tap coordinates. Check browser hit testing separately.
        if (browserName === "webkit") await control.press("Enter");
        else await control.tap();
        await expect(control).toHaveAttribute("aria-expanded", "true");
        await expect.poll(() => panel(page).evaluate((element) => {
          const bounds = element.getBoundingClientRect();
          const frame = element.querySelector("[data-about-portrait]")!.getBoundingClientRect();
          const visible = element.querySelectorAll('header, footer, footer a, footer select, [data-about-chapter] button, [data-about-body][aria-hidden="false"]');
          const buttons = Array.from(element.querySelectorAll("[data-about-chapter] button"));
          const labels = buttons.map((button) => button.getBoundingClientRect());
          return bounds.top >= -1 && bounds.bottom <= window.innerHeight + 1 &&
            Array.from(visible).every((node) => {
              const rect = node.getBoundingClientRect();
              return rect.width > 0 && rect.height > 0 && rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1;
            }) && labels.every((label, index) => label.height >= 44 && buttons[index].contains(
              document.elementFromPoint(label.x + label.width / 2, label.y + label.height / 2),
            )) &&
            labels[0].right <= frame.left + 1 && labels[2].right <= frame.left + 1 && labels[1].left >= frame.right - 1;
        })).toBe(true);
      }
    });
  }

  test("keeps About reachable with enlarged text on a shorter horizontal screen", async ({ page, browserName }) => {
    await setCssViewport(page, { width: 667, height: 375 });
    await openAbout(page, "/es");
    await page.addStyleTag({ content: "html { font-size: 150% }" });
    await expect(chapter(page, "origin")).toBeVisible();
    await expect(panel(page)).not.toHaveAttribute("data-story-pinned", "true");
    const practice = chapter(page, "practice");
    if (browserName === "webkit") await practice.press("Enter");
    else await practice.tap();
    const body = panel(page).locator('#about-story-practice[aria-hidden="false"]');
    await expectParagraphReachable(body);
    const contact = panel(page).locator('footer a[href="#contact"]');
    await contact.scrollIntoViewIfNeeded();
    await expect(contact).toBeInViewport();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  });
});
