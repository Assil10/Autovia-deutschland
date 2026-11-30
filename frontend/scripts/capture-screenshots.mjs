import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const baseUrl = process.env.AUTOVIA_URL ?? "http://127.0.0.1:5174";
const apiUrl = process.env.AUTOVIA_API_URL ?? "http://127.0.0.1:8000";
const outputDir = resolve(process.cwd(), "..", "docs", "screenshots");

mkdirSync(outputDir, { recursive: true });

async function waitForServer(url, label) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Server is still starting.
    }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`${label} is not reachable at ${url}`);
}

async function shoot(page, path, url, prepare) {
  await page.goto(url, { waitUntil: "networkidle" });
  if (prepare) await prepare(page);
  await page.waitForTimeout(700);
  await page.screenshot({ path: resolve(outputDir, path), animations: "disabled" });
  console.log(`saved ${path}`);
}

await waitForServer(`${baseUrl}/`, "Frontend");
await waitForServer(`${apiUrl}/health`, "Backend");

const vehicleResponse = await fetch(`${apiUrl}/api/v1/vehicles?page_size=1`);
const vehicleData = await vehicleResponse.json();
const vehicleId = vehicleData.items?.[0]?.id;
if (!vehicleId) throw new Error("No vehicle found for the detail screenshot");

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  locale: "de-DE",
});

try {
  await shoot(page, "01-startseite.png", `${baseUrl}/`);

  await shoot(page, "02-marktplatz.png", `${baseUrl}/fahrzeuge?manufacturer=bmw&price_max=30000`, async (p) => {
    await p.locator('a[href^="/fahrzeuge/"]').first().waitFor();
  });

  await shoot(page, "03-fahrzeugdetail.png", `${baseUrl}/fahrzeuge/${vehicleId}`, async (p) => {
    await p.locator("h1").first().waitFor();
  });

  await shoot(page, "04-haendler.png", `${baseUrl}/haendler`, async (p) => {
    await p.locator('a[href^="/haendler/"]').first().waitFor();
  });

  await shoot(page, "05-finanzierung.png", `${baseUrl}/finanzierung`, async (p) => {
    await p.getByText(/Finanzierung/i).first().waitFor();
  });

  await shoot(page, "06-anmeldung.png", `${baseUrl}/anmelden`, async (p) => {
    await p.emulateMedia({ colorScheme: "dark" });
    await p.getByRole("heading", { name: "Melden Sie sich an." }).waitFor();
  });

  await shoot(page, "07-ki-assistent.png", `${baseUrl}/ai`, async (p) => {
    await p.emulateMedia({ colorScheme: "light" });
    await p
      .locator("aside")
      .getByRole("button", { name: /zuverlässigen Kombi/ })
      .click();
    await p.getByText(/AUTOVIA-Datenbank/).last().waitFor({ timeout: 20_000 });
  });

  await shoot(page, "08-konto.png", `${baseUrl}/anmelden`, async (p) => {
    await p.getByRole("button", { name: "Als Kunde anmelden" }).click();
    await p.waitForURL(/\/konto$/);
    await p.getByRole("heading", { name: /Willkommen zurück/ }).waitFor();
    await p.getByRole("heading", { name: "Ihr AUTOVIA-Konto" }).waitFor();
  });

  await shoot(page, "09-merkliste.png", `${baseUrl}/merkliste`, async (p) => {
    await p.getByRole("heading", { name: "Ihre Favoriten." }).waitFor();
    await p.locator(".private-vehicle-card").first().waitFor();
  });
} finally {
  await browser.close();
}

console.log(`Screenshots written to ${outputDir}`);
