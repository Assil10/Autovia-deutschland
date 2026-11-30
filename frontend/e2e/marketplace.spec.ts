import { expect, test } from "@playwright/test";

test("Marktplatz synchronisiert Filter und Sortierung mit der URL", async ({ page }) => {
  await page.goto("/fahrzeuge?manufacturer=bmw&price_max=30000");

  await expect(page.getByRole("heading", { name: "Finden Sie Ihr nächstes Fahrzeug." })).toBeVisible();
  await expect(page.getByLabel("Sortierung")).toBeVisible();
  await expect(page.locator("article").first()).toBeVisible();
  await expect(page).toHaveURL(/manufacturer=bmw/);
  await expect(page).toHaveURL(/price_max=30000/);

  await page.getByLabel("Sortierung").selectOption("price_asc");
  await expect(page).toHaveURL(/sort=price_asc/);
});

test("Fahrzeugdetail zeigt echte Inseratsdaten und Symbolbilder", async ({ page }) => {
  await page.goto("/fahrzeuge?page_size=12");
  await expect(page.locator("article").first()).toBeVisible();

  await page.locator("article a").first().click();
  await expect(page).toHaveURL(/\/fahrzeuge\/[0-9a-f-]{36}/);
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.getByText(/Symbolbilder/i).first()).toBeVisible();
});
