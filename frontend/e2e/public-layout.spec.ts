import { expect, test, type Page } from "@playwright/test";

const innerPages = [
  "/fahrzeuge",
  "/ai",
  "/haendler",
  "/vergleich",
  "/finanzierung",
  "/registrieren",
  "/haendler-registrieren",
  "/datenschutz",
];

const viewports = [
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    body: document.body.scrollWidth - document.body.clientWidth,
  }));
  expect(overflow.document, `Dokument: ${JSON.stringify(overflow)}`).toBeLessThanOrEqual(1);
  expect(overflow.body, `Body: ${JSON.stringify(overflow)}`).toBeLessThanOrEqual(1);
}

async function expectTitleBelowNavbar(page: Page) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForFunction(() => window.scrollY === 0);

  const navbar = await page.locator("header").boundingBox();
  const title = await page.locator("main h1").first().boundingBox();
  expect(navbar).not.toBeNull();
  expect(title).not.toBeNull();
  expect(title!.y).toBeGreaterThanOrEqual(navbar!.y + navbar!.height - 1);
}

for (const viewport of viewports) {
  test.describe(`Öffentliches Layout bei ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    test("Innenseiten ohne Überlauf und mit Titel unterhalb der Navigation", async ({ page }) => {
      for (const path of innerPages) {
        await page.goto(path);
        await expect(page.locator("main h1").first()).toBeVisible();
        await expectTitleBelowNavbar(page);
        await expectNoHorizontalOverflow(page);
      }
    });

    test("Anmelden-Schaltfläche bleibt vollständig sichtbar", async ({ page }) => {
      await page.goto("/ai");
      if (viewport.width < 640) {
        await page.getByRole("button", { name: "Menü öffnen" }).click();
      }
      const loginLink = page.locator('header a[href="/anmelden"]:visible').first();
      await expect(loginLink).toBeVisible();
      const box = await loginLink.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 1);
    });
  });
}

test("Startseite: Navigation ist oben transparent und nach dem Scrollen fest", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  const header = page.locator("header");
  await expect(header).toHaveClass(/nav-transparent/);
  await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  await page.mouse.wheel(0, 320);
  await expect(header).toHaveClass(/nav-shell/, { timeout: 3000 });
  await expect(header).toHaveCSS("background-color", "rgba(11, 18, 32, 0.92)");
});

test("Innenseiten starten unterhalb der festen Navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/fahrzeuge");

  const paddingTop = await page.locator("main").evaluate((element) => getComputedStyle(element).paddingTop);
  const headerHeight = await page.locator("header").evaluate((element) => element.getBoundingClientRect().height);
  expect(parseFloat(paddingTop)).toBeGreaterThanOrEqual(headerHeight - 1);
});
