import { expect, test } from "@playwright/test";

test("AUTOVIA AI antwortet mit Inseraten aus der Datenbank", async ({ page }) => {
  await page.goto("/ai");

  await page
    .locator("aside")
    .getByRole("button", {
      name: "Ich suche einen zuverlässigen Kombi unter 25.000 Euro, mit Automatik und weniger als 100.000 Kilometern.",
    })
    .click();

  await expect(page.getByText(/AUTOVIA-Datenbank/).last()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/Keine verbindliche Beratung/).last()).toBeVisible();
});
