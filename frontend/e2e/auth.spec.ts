import { expect, test } from "@playwright/test";

test("Demo-Kunde kann sich anmelden und sieht sein Konto", async ({ page }) => {
  await page.goto("/anmelden");
  await expect(page.getByText("Demo-Zugänge")).toBeVisible();

  await page.getByRole("button", { name: "Als Kunde anmelden" }).click();

  await expect(page).toHaveURL(/\/konto$/);
  await expect(page.getByRole("heading", { name: "Hallo, Sophie." })).toBeVisible();
  await expect(page.getByRole("complementary").getByText("customer@autovia.de")).toBeVisible();
});

test("Demo-Admin erreicht das Kontrollzentrum", async ({ page }) => {
  await page.goto("/anmelden");
  await page.getByRole("button", { name: "Als Administrator anmelden" }).click();

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "AUTOVIA Kontrollzentrum." })).toBeVisible();
});
