import { expect, test, type Page } from "@playwright/test";

const contactCases = [
  { path: "/", locale: "en", sent: "Message sent. Thanks for getting in touch.", retry: "Try again", dismiss: "Dismiss notification", failure: /^I couldn’t confirm delivery/ },
  { path: "/es", locale: "es", sent: "Mensaje enviado. Gracias por escribirme.", retry: "Reintentar", dismiss: "Cerrar notificación", failure: /^No se pudo confirmar el envío/ },
] as const;

for (const copy of contactCases) {
  test(`Contact announces delivery and errors in a toast in ${copy.locale}`, async ({ page }) => {
    let status = 502;
    await page.setViewportSize(copy.locale === "es" ? { width: 390, height: 844 } : { width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route("**/api/contact", async (route) => {
      expect(route.request().postDataJSON()).toMatchObject({ locale: copy.locale, email: "test@example.invalid" });
      await route.fulfill({ status, json: status === 200 ? { ok: true } : { ok: false, code: "delivery_failed" } });
    });
    await page.goto(copy.path + "#contact");
    const form = page.locator("#contact form");
    const name = form.locator('[name="name"]');
    const email = form.locator('[name="email"]');
    const message = form.locator('[name="message"]');
    const submit = form.locator('[type="submit"]');
    const announcements = page.locator("#contact-notifications");
    const toast = page.locator("[data-contact-toast]");
    const dismiss = toast.getByRole("button", { name: copy.dismiss });
    await name.fill("Portfolio QA");
    await email.fill("test@example.invalid");
    await message.fill("Local form fixture");
    await submit.press("Enter");
    await expect(toast).toContainText(copy.failure);
    await expect(announcements.getByRole("alert")).toHaveText(copy.failure);
    await expect(submit).toBeFocused();
    await expect(submit).toHaveAccessibleName(copy.retry);
    await expect(message).toHaveValue("Local form fixture");
    await expect(page.locator("#contact").getByRole("status")).not.toContainText(copy.failure);
    await dismiss.focus();
    await dismiss.press("Enter");
    await expect(toast).toHaveCount(0);
    await expect(submit).toBeFocused();

    await submit.press("Enter");
    await expect(toast).toBeVisible();
    await message.focus();
    await dismiss.click();
    await expect(toast).toHaveCount(0);
    await expect(message).toBeFocused();
    await page.mouse.move(0, 0);

    await page.clock.install();
    status = 200;
    await submit.press("Enter");
    await expect(toast).toContainText(copy.sent);
    await expect(announcements.getByRole("status")).toHaveText(copy.sent);
    await expect(message).toHaveValue("");
    await dismiss.focus();
    await page.clock.runFor(6500);
    await expect(toast).toBeVisible();
    await submit.focus();
    await page.clock.runFor(6000);
    await expect(toast).toHaveCount(0);
  });
}

async function traceScroll(page: Page) {
  await page.evaluate(() => {
    document.documentElement.dataset.scrollPositions = String(scrollY);
    window.addEventListener("scroll", () => {
      const html = document.documentElement;
      html.dataset.scrollPositions += "," + scrollY;
    }, { passive: true });
  });
}

async function expectAligned(page: Page, id: string) {
  await expect.poll(() => page.evaluate((id) => {
    const target = document.getElementById(id)!;
    const top = target.getBoundingClientRect().top + scrollY;
    const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    return Math.abs(scrollY - Math.max(0, top - margin));
  }, id)).toBeLessThanOrEqual(3);
}

test("Home anchors and Engineering animate in full motion and restore history", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#hero");
  await expect(page.locator("html")).toHaveClass(/\blenis\b/, { timeout: 15000 });
  await traceScroll(page);
  await page.locator('#hero a[href="#work"]').click();
  await expect(page).toHaveURL(/#work$/);
  await expectAligned(page, "work");
  await expect(page.locator("#work")).toBeFocused();
  const positions = (await page.locator("html").getAttribute("data-scroll-positions"))!;
  expect(new Set(positions.split(",")).size).toBeGreaterThan(3);
  await page.goBack();
  await expect(page).toHaveURL(/#hero$/);
  await expectAligned(page, "hero");

  await page.evaluate(() => { window.location.hash = "#capabilities"; });
  await expectAligned(page, "capabilities");
  await traceScroll(page);
  const id = "capability-backend-data-systems";
  await page.locator(`#${id} > summary`).press("Enter");
  await expect(page.locator(`#${id}`)).toHaveAttribute("open", "");
  await expectAligned(page, id);
  expect(new Set((await page.locator("html").getAttribute("data-scroll-positions"))!.split(",")).size).toBeGreaterThan(3);

  await page.evaluate(() => {
    for (const hash of ["#work", "#contact"]) {
      document.querySelector<HTMLAnchorElement>(`#hero a[href="${hash}"]`)?.click();
    }
  });
  await expect(page).toHaveURL(/#contact$/);
  await expectAligned(page, "contact");
  await expect(page.locator("html")).not.toHaveClass(/\blenis-smooth\b/);
  await expect(page.locator("#contact")).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/#work$/);
  await expectAligned(page, "work");
});

test("reduced motion keeps the Home chapter jump immediate", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#hero");
  await traceScroll(page);
  await page.locator('#hero a[href="#work"]').press("Enter");
  await expect(page).toHaveURL(/#work$/);
  await expectAligned(page, "work");
  await expect(page.locator("html")).not.toHaveClass(/\blenis\b/);
  expect(new Set((await page.locator("html").getAttribute("data-scroll-positions"))!.split(",")).size).toBeLessThanOrEqual(2);
});

test("the mobile index releases its scroll lock before the chapter movement", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/es#hero");
  await expect(page.locator("html")).toHaveClass(/\blenis\b/, { timeout: 15000 });
  await page.getByRole("button", { name: "Menú", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await traceScroll(page);
  await dialog.getByRole("link", { name: "Destacados" }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#work$/);
  await expectAligned(page, "work");
  expect(new Set((await page.locator("html").getAttribute("data-scroll-positions"))!.split(",")).size).toBeGreaterThan(3);
});
