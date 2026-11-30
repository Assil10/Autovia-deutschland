import { expect, test, type Page } from "@playwright/test";
import os from "node:os";
import path from "node:path";

const viewports = [
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
  { width: 390, height: 844 },
];

async function loginAsCustomer(page: Page) {
  await page.goto("/anmelden");
  await page.getByRole("button", { name: "Als Kunde anmelden" }).click();
  await expect(page).toHaveURL(/\/konto$/);
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    body: document.body.scrollWidth - document.body.clientWidth,
  }));
  expect(overflow.document, `Dokument: ${JSON.stringify(overflow)}`).toBeLessThanOrEqual(1);
  expect(overflow.body, `Body: ${JSON.stringify(overflow)}`).toBeLessThanOrEqual(1);
}

for (const viewport of viewports) {
  test(`Konto-Übersicht bei ${viewport.width}×${viewport.height} ohne horizontalen Überlauf`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await loginAsCustomer(page);
    await expect(page.getByRole("heading", { name: "Willkommen zurück, Sophie." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Ihr AUTOVIA-Konto" })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(os.tmpdir(), `autovia-konto-${viewport.width}.png`),
      fullPage: true,
    });
  });

  test(`Merkliste bei ${viewport.width}×${viewport.height} ohne horizontalen Überlauf`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await loginAsCustomer(page);
    await page.goto("/merkliste");
    await expect(page.getByRole("heading", { name: "Ihre Favoriten." })).toBeVisible();
    await expect(page.getByText(/Fahrzeuge gemerkt/).first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(os.tmpdir(), `autovia-merkliste-${viewport.width}.png`),
      fullPage: true,
    });
  });
}
