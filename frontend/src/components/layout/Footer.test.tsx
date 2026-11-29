import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Footer } from "./Footer";

describe("Footer", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it("zeigt ausschließlich echte Navigationsziele auf Deutsch", () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: /Fahrzeugvergleich/ })).toHaveAttribute(
      "href",
      "/vergleich",
    );
    expect(screen.getAllByRole("link", { name: "Händlerportal" })).toHaveLength(1);
    expect(screen.getByText(/synthetische Beispieldaten/)).toBeInTheDocument();
  });

  it("verursacht keine doppelten React-Keys", () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );

    const messages = errorSpy.mock.calls.map((call) => call.join(" ")).join(" ");
    expect(messages).not.toContain("same key");
  });
});
