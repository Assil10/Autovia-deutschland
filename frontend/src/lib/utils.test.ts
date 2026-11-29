import { describe, expect, it } from "vitest";
import {
  conditionLabel,
  formatDate,
  formatKm,
  formatNumber,
  formatPrice,
  initials,
  statusLabel,
} from "./utils";

describe("AUTOVIA Formatierung", () => {
  it("formatiert Preise im deutschen Währungsformat", () => {
    expect(formatPrice(19294).replace(/\u00a0/g, " ")).toBe("19.294 €");
    expect(formatPrice(0).replace(/\u00a0/g, " ")).toBe("0 €");
  });

  it("formatiert Zahlen und Laufleistung mit Tausendertrennzeichen", () => {
    expect(formatNumber(1234567)).toBe("1.234.567");
    expect(formatKm(79784)).toBe("79.784 km");
  });

  it("formatiert Datumsangaben auf Deutsch und behandelt leere Werte", () => {
    expect(formatDate("2024-05-01")).toBe("01.05.2024");
    expect(formatDate(null)).toBe("–");
  });

  it("übersetzt technische Zustands- und Statuswerte", () => {
    expect(conditionLabel("new")).toBe("Neuwagen");
    expect(conditionLabel("used")).toBe("Gebrauchtwagen");
    expect(statusLabel("published")).toBe("Veröffentlicht");
    expect(statusLabel("pending")).toBe("In Prüfung");
    expect(statusLabel("unknown_value")).toBe("unknown_value");
  });

  it("bildet Initialen aus dem Namen", () => {
    expect(initials("Sophie Neumann")).toBe("SN");
    expect(initials("  Max  ")).toBe("M");
  });
});
