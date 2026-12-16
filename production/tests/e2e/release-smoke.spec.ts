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
    await expect(page.getByRole("link", { name: "Instagram", exact: true })).toHaveAttribute(
      "href", "https://www.instagram.com/cesar.dan21/",
    );
  });
}

for (const { path, locale } of homeRoutes) {
  test(`Home chapters and compact engineering panels in ${locale}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const viewport of [
      { width: 1440, height: 900 }, { width: 1280, height: 720 },
      { width: 390, height: 844 }, { width: 360, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));

      const topics = page.locator('#capabilities details[name="engineering-dossier"]');
      const openTopic = page.locator('#capabilities details[name="engineering-dossier"][open]');
      await expect(topics).toHaveCount(5);
      await expect(openTopic).toHaveCount(0);

      const sizes = await page.evaluate(() => {
        const header = document.querySelector("header")!.getBoundingClientRect();
        const available = innerHeight - header.height;
        const chapters = ["hero", "capabilities", "about", "contact"].map(id => {
          const section = document.getElementById(id)!;
          const body = id === "about" ? section.firstElementChild! : section;
          const bounds = body.getBoundingClientRect();
          const edition = id === "hero" ? section.previousElementSibling?.getBoundingClientRect().height ?? 0 : 0;
          return { id, actual: bounds.height + edition, available };
        });
        const projectScreens = [...document.querySelectorAll("#work article")].map(article => ({
          id: article.getAttribute("aria-labelledby")!,
          actual: (article.closest("[data-work-screen]") ?? article).getBoundingClientRect().height,
          available,
        }));
        return [...chapters, ...projectScreens];
      });
      for (const { id, actual, available } of sizes) {
        expect.soft(actual, `${id} fills the space below the header at ${viewport.width}px`).toBeGreaterThanOrEqual(available - 3);
        expect.soft(actual, `${id} fits the space below the header at ${viewport.width}px`).toBeLessThanOrEqual(available + 3);
      }

      const lastSummary = topics.last().locator(":scope > summary");
      const closingLine = page.locator("#capabilities > p:last-child");
      const lastRow = (await lastSummary.boundingBox())!;
      const closing = (await closingLine.boundingBox())!;
      expect(Math.abs(closing.y - lastRow.y - lastRow.height)).toBeLessThanOrEqual(2);
      for (const card of await page.locator("#work article").all()) {
        const tags = card.getByRole("list", { name: locale === "en" ? "Technologies" : "Tecnologías" });
        await expect(tags.getByText("TypeScript", { exact: true })).toBeVisible();
      }

      for (let i = 0; i < 5; i++) {
        const summary = topics.nth(i).locator(":scope > summary");
        await summary.press("Enter");
        await expect(openTopic).toHaveCount(1);
        const panel = openTopic.locator("[data-editorial-panel]");
        await expect(panel.getByRole("figure")).toBeVisible();
        await expect(panel.locator("figure + dl > div")).toHaveCount(2);
        await expect(panel.getByRole("link")).toHaveCount(1);
        const panelHeight = (await panel.boundingBox())!.height;
        expect.soft(panelHeight, `topic ${i + 1} fits at ${viewport.width}px`).toBeLessThanOrEqual(
          sizes[0].available * (viewport.width > 800 ? 1 : 2),
        );
      }

      await openTopic.locator(":scope > summary").press("Enter");
      await expect(openTopic).toHaveCount(0);
      for (const id of ["work", "capabilities", "about", "contact"]) {
        await page.evaluate(hash => { window.location.hash = hash; }, id);
        await expect.poll(() => page.evaluate(hash => {
          const header = document.querySelector("header")!.getBoundingClientRect();
          return Math.abs(document.getElementById(hash)!.getBoundingClientRect().top - header.bottom);
        }, id)).toBeLessThanOrEqual(3);
      }
    }
  });
}

for (const { path, locale } of homeRoutes) {
  test(`compact Home preserves the playgrounds and project links in ${locale}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const viewport of [{ width: 320, height: 568 }, { width: 667, height: 375 }]) {
      await page.setViewportSize(viewport);
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const available = await page.locator("header").first().evaluate(header => innerHeight - header.getBoundingClientRect().height);

      const work = page.locator("#work");
      for (const screen of await work.locator("[data-work-screen]").all()) {
        expect(Math.abs((await screen.boundingBox())!.height - available)).toBeLessThanOrEqual(3);
        const facts = screen.locator("details > summary");
        await facts.click();
        await expect(screen.locator("details dl")).toBeVisible();
        await facts.press("Enter");
        await expect(screen.locator("details dl")).toBeHidden();
        await expect(screen.getByRole("link", { name: /case study|ver caso/i })).toBeVisible();
      }

      const topics = page.locator('#capabilities details[name="engineering-dossier"]');
      for (const topic of await topics.all()) {
        const summary = topic.locator(":scope > summary");
        await summary.press("Enter");
        const panel = topic.locator("[data-editorial-panel]");
        expect((await panel.boundingBox())!.height).toBeLessThanOrEqual(available * 2 + 3);
        const notes = panel.getByText(locale === "es" ? "Notas técnicas" : "Technical notes", { exact: true });
        await notes.press("Enter");
        await expect(panel.locator("figcaption dl")).toBeVisible();
        await summary.press("Enter");
      }

      const contact = page.locator("#contact");
      await expect(contact.locator('a[href^="mailto:"]')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    }
  });
}

test("FAQ animates both directions and handles an interrupted close", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#faq");
  const item = page.locator("#faq details").last();
  const summary = item.locator("summary");
  const contact = item.getByRole("link", { name: "Go to contact" });

  await summary.press("Enter");
  await expect(item).toHaveAttribute("data-faq-animating", "open");
  await expect(item).not.toHaveAttribute("data-faq-animating");
  await expect(contact).toBeVisible();

  await summary.press("Enter");
  await expect(item).toHaveAttribute("data-faq-animating", "closed");
  await summary.press("Enter");
  await expect(item).not.toHaveAttribute("data-faq-animating");
  await expect(contact).toBeVisible();

  await summary.press("Space");
  await expect(item).toHaveAttribute("data-faq-animating", "closed");
  await expect(contact).toBeHidden();
  await expect(summary).toBeFocused();
});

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

test("unconfigured APIs fail closed and Contact keeps its envelope", async ({ page, request, baseURL }) => {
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
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/es#contact");
  await expect(page.locator("#contact [data-contact-envelope]")).toBeVisible();
  await expect(page.locator("#contact form")).toHaveCount(0);
  await expect(page.locator('#contact a[href^="mailto:"]')).toBeVisible();
});

test("Contact waits for the panel after an engineering disclosure changes its position", async ({ page }) => {
  test.skip(process.env.PORTFOLIO_SMOKE_UNCONFIGURED !== "1", "Local release build without provider credentials");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");

  const panel = page.locator("#contact [data-contact-form-available]");
  const stroke = panel.locator("[data-contact-stroke]").first();
  await expect(panel).toHaveCSS("opacity", "0", { timeout: 15000 });
  await expect(stroke).toHaveCSS("stroke-dashoffset", "1px");

  const initialTop = await panel.evaluate(el => window.scrollY + el.getBoundingClientRect().top);
  const disclosure = page.locator("#capability-backend-data-systems");
  await disclosure.locator("summary").press("Enter");
  await expect(disclosure).toHaveAttribute("open", "");
  // Let the disclosure's own navigation finish before sampling the stale Contact offset.
  await expect.poll(() => disclosure.evaluate((element) =>
    Math.abs(element.getBoundingClientRect().top - (Number.parseFloat(getComputedStyle(element).scrollMarginTop) || 0)),
  )).toBeLessThanOrEqual(3);
  await expect(page.locator("html")).not.toHaveClass(/\blenis-smooth\b/);
  await page.evaluate(top => {
    window.scrollTo({ top: top - innerHeight * 0.7, behavior: "instant" });
    return new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  }, initialTop);
  expect(await panel.evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThan(844);
  await expect(panel).toHaveCSS("opacity", "0");

  await panel.scrollIntoViewIfNeeded();
  await expect(panel).toHaveCSS("opacity", "1");
  await expect(stroke).toHaveCSS("stroke-dashoffset", "0px");
});
