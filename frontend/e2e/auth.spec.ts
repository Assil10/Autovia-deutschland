import { expect, test } from "@playwright/test";

test("Demo-Kunde kann sich anmelden und sieht sein Konto", async ({ page }) => {
  await page.goto("/anmelden");
  await expect(page.getByText("Demo-Zugänge")).toBeVisible();

  await page.getByRole("button", { name: "Als Kunde anmelden" }).click();

  await expect(page).toHaveURL(/\/konto$/);
  await expect(page.getByRole("heading", { name: "Willkommen zurück, Sophie." })).toBeVisible();
  await expect(page.getByRole("complementary").getByText("customer@autovia.de")).toBeVisible();
});

test("Demo-Admin erreicht das Kontrollzentrum", async ({ page }) => {
  await page.goto("/anmelden");
  await page.getByRole("button", { name: "Als Administrator anmelden" }).click();

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "AUTOVIA Kontrollzentrum." })).toBeVisible();
});

for (const viewport of [
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
]) {
  test(`Anmeldung bleibt bei ${viewport.width}×${viewport.height} ohne Seiten-Scroll sichtbar`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/anmelden");
    await expect(page.getByRole("heading", { name: "Melden Sie sich an." })).toBeVisible();

    const metrics = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      clientHeight: document.documentElement.clientHeight,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));

    expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.clientHeight + 1);
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);

    const label = await page.getByText("Willkommen zurück").boundingBox();
    expect(label?.y ?? 0).toBeGreaterThanOrEqual(80);

    const navbarBlur = await page.locator("header").evaluate((el) => getComputedStyle(el).backdropFilter);
    expect(navbarBlur).toContain("blur");
  });
}

test("Anmeldung hat auf Mobilgeräten keinen horizontalen Überlauf", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/anmelden");
  await expect(page.getByRole("heading", { name: "Melden Sie sich an." })).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});
