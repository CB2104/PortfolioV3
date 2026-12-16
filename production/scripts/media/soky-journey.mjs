import { expect } from "@playwright/test";

const dish = "Fuji Soky";

async function hold(page, milliseconds) {
  // Deliberate editorial pause after the expected UI state is visible.
  await page.waitForTimeout(milliseconds);
}

async function click(control, page, cursor) {
  await control.scrollIntoViewIfNeeded();
  if (cursor) await control.hover();
  await control.click();
}

export async function captureSoky({ page, context, target, cursor, mark, poster }) {
  await context.route("**/*", async (route) => {
    const request = route.request();
    const hostname = new URL(request.url()).hostname;
    const isMessaging = /(^|\.)(wa\.me|whatsapp\.com)$/i.test(hostname);
    if (isMessaging || !["GET", "HEAD", "OPTIONS"].includes(request.method())) {
      await route.abort();
      return;
    }
    await route.continue();
  });

  const menu = new URL("/menu", target);
  const response = await page.goto(menu.href, { waitUntil: "domcontentloaded" });
  if (!response?.ok()) throw new Error("SOKY menu unavailable");
  const sections = page.getByRole("navigation", { name: "Secciones del menú" });
  await expect(sections).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  mark("showcaseStart");
  await hold(page, 1700);

  await click(sections.getByRole("link", { name: "Rolls", exact: true }), page, cursor);
  const dishLink = page.getByRole("link", { name: "Ver detalles de " + dish, exact: true });
  await expect(dishLink).toBeVisible();
  await hold(page, 2000);
  await click(dishLink, page, cursor);

  const add = page.getByRole("button", { name: "Añadir al carrito", exact: true });
  await expect(add).toBeEnabled();
  await hold(page, 650);
  mark("previewStart");
  await poster();
  await hold(page, 1500);
  await click(add, page, cursor);
  const drawer = page.getByRole("dialog", { name: "TU PEDIDO" });
  await expect(drawer.getByRole("link", { name: dish, exact: true })).toBeVisible();
  mark("itemAdded");
  await hold(page, 4650);
  mark("previewEnd");

  await click(drawer.getByRole("link", { name: "Continuar pedido", exact: true }), page, cursor);
  await expect(page.getByRole("heading", { name: "RESUMEN DEL PEDIDO" })).toBeVisible();
  await expect(page.getByText(dish, { exact: true }).first()).toBeVisible();
  mark("cartVisible");
  await hold(page, 2000);

  await click(page.getByRole("button", { name: "Retiro en el local", exact: true }), page, cursor);
  await hold(page, 1300);
  const summary = page.getByRole("complementary", { name: "RESUMEN DEL PEDIDO" });
  await summary.scrollIntoViewIfNeeded();
  mark("summaryVisible");
  // The demo may have no valid exchange rate, so the order summary is the
  // stable closing shot. A prepared message is shown only when available.
  const prepare = summary.getByRole("button", { name: "Preparar vista previa demo", exact: true });
  const toggle = summary.getByRole("button", { name: "Vista previa del mensaje", exact: true });
  if (await prepare.isEnabled()) {
    await click(toggle, page, cursor);
    const draft = page.locator("#cart-message-preview");
    if ((await draft.textContent())?.includes(dish)) {
      await draft.scrollIntoViewIfNeeded();
      mark("draftVisible");
    } else {
      await click(toggle, page, cursor);
    }
  }
  await hold(page, 5100);
  mark("showcaseEnd");

  if (context.pages().length !== 1 || new URL(page.url()).origin !== target.origin) {
    throw new Error("SOKY capture left the demo");
  }
}

