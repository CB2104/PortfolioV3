import { expect, test } from "@playwright/test";

const homeRoutes = [
  { path: "/", locale: "en", skip: "Skip to main content", contact: "Go to contact" },
  { path: "/es", locale: "es", skip: "Ir al contenido principal", contact: "Ir a contacto" },
] as const;

for (const { path, locale, skip, contact } of homeRoutes) {
  test("keyboard navigation and direct contact on " + path, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: skip, exact: true })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();

    const faq = page.locator("#faq");
    const summary = faq.locator("details > summary").last();
    await summary.focus();
    await page.keyboard.press("Enter");
    const action = faq.getByRole("link", { name: contact, exact: true });
    await expect(action).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(action).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.locator("#contact")).toBeVisible();
    await expect(page.locator('#contact a[href^="mailto:"]')).toHaveCount(1);
  });
}

test("direct public cases, locale alternatives and closed provisional slugs", async ({ page, request }) => {
  const origin = process.env.PORTFOLIO_SMOKE_EXPECT_ORIGIN;
  const indexable = process.env.PORTFOLIO_SMOKE_EXPECT_INDEXABLE;
  for (const slug of ["soky", "mojito"]) {
    const path = "/es/projects/" + slug;
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator('[hrefLang="en"]:visible')).toHaveAttribute("href", "/projects/" + slug);
    if (indexable) {
      const robots = page.locator('meta[name="robots"]');
      if (indexable === "1") {
        await expect(robots).not.toHaveAttribute("content", /noindex/);
      } else {
        await expect(robots).toHaveAttribute("content", /noindex/);
      }
    }
    if (origin) {
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", origin + path);
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", origin + "/projects/" + slug);
    }
  }
  expect((await request.get("/projects/teslo-backend")).status()).toBe(404);
  if (origin && indexable === "1") {
    const xml = await (await request.get("/sitemap.xml")).text();
    expect(xml).toContain(origin + "/es/projects/mojito");
    expect(xml).not.toContain("teslo-backend");
  }
});

test("unconfigured APIs fail closed and preserve the public email path", async ({ request, baseURL }) => {
  test.skip(process.env.PORTFOLIO_SMOKE_UNCONFIGURED !== "1", "Local release build without provider credentials");
  if (!baseURL) throw new Error("Playwright base URL is required");
  const response = await request.post("/api/contact", {
    headers: { Origin: new URL(baseURL).origin, "Sec-Fetch-Site": "same-origin" }, data: {},
  });
  expect(response.status()).toBe(503);
  expect((await request.post("/api/chat", { data: {} })).status()).toBe(404);
  expect((await request.post("/api/contact", {
    headers: { Origin: "https://outside.example", "Sec-Fetch-Site": "cross-site" }, data: {},
  })).status()).toBe(403);
});
