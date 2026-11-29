import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "@/lib/api";
import type { FinancingResult } from "@/lib/types";
import { FinancingCalculator } from "./FinancingCalculator";

vi.mock("@/lib/api", () => ({
  default: { post: vi.fn() },
  getApiError: () => "Finanzierung nicht verfügbar.",
}));

const result: FinancingResult = {
  price: 20000,
  down_payment: 3000,
  loan_amount: 17000,
  monthly_installment: 377.42,
  total_repayment: 18116.16,
  total_interest: 1116.16,
  months: 48,
  annual_rate: 4.9,
  schedule: [{ month: 1, interest: 69.42, principal: 308, balance: 16692 }],
  disclaimer: "Unverbindliche Orientierung.",
};

function renderCalculator() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <FinancingCalculator initialPrice={20000} />
    </QueryClientProvider>,
  );
}

describe("FinancingCalculator", () => {
  beforeEach(() => {
    vi.mocked(api.post).mockResolvedValue({ data: result } as never);
  });

  it("berechnet die monatliche Rate automatisch und zeigt sie auf Deutsch an", async () => {
    renderCalculator();

    expect(await screen.findByText(/377/)).toBeInTheDocument();
    expect(screen.getByText(/Unverbindliche Orientierung/)).toBeInTheDocument();
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        "/financing/calculate",
        expect.objectContaining({
          price: 20000,
          down_payment: 3000,
          annual_rate: 4.9,
          months: 48,
        }),
      );
    });
  });
});
