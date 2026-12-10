import { test, expect } from "@playwright/test";

test("shared filters, navigation, focus and full route", async ({ page }) => {
  await page.goto("/projects?q=react&tech=typescript");
  const search = page.getByRole("searchbox");
  await expect(search).toHaveValue("react");
  await expect(page.getByRole("button", { name: /typescript/i })).toHaveAttribute("aria-pressed", "true");
  await search.fill("soky");
  const link = page.getByRole("link", { name: /soky sushi/i });
  await link.click();
  await expect(page).toHaveURL(/\/projects\/soky/);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(page.locator("[data-preview-state=playing]")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(search).toHaveValue("soky");
  await expect(link).toBeFocused();
  await page.goForward();
  await expect(dialog).toBeVisible();
  await page.reload();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "SOKY Sushi" })).toBeVisible();
});

test("direct localized route and unknown slug", async ({ page }) => {
  await page.goto("/es/projects/mojito");
  await expect(page.getByRole("heading", { name: "Mojito" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const response = await page.goto("/projects/does-not-exist");
  expect(response?.status()).toBe(404);
});

test("archive mobile reduced motion has no automatic video request", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const requests: string[] = [];
  page.on("request", request => { if (request.url().endsWith(".mp4")) requests.push(request.url()); });
  await page.goto("/es/projects");
  await expect(page.getByRole("heading", { name: /archivo de proyectos/i })).toBeVisible();
  expect(requests).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("capture archive and project presentations", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/projects");
  await page.screenshot({ path: testInfo.outputPath("archive-desktop.png") });
  await page.getByRole("link", { name: /soky sushi/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("overlay-desktop.png") });
  await page.goto("/projects/soky");
  await page.screenshot({ path: testInfo.outputPath("detail-desktop.png") });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/es/projects");
  await page.screenshot({ path: testInfo.outputPath("archive-mobile.png") });
  await page.getByRole("link", { name: /soky sushi/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("overlay-mobile.png") });
  await page.goto("/es/projects/mojito");
  await page.screenshot({ path: testInfo.outputPath("mojito-mobile.png") });
});
