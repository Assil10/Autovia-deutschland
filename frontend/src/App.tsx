import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { CompareProvider } from "@/contexts/CompareContext";
import { ToastProvider } from "@/contexts/ToastContext";
import { Layout } from "@/components/layout/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { HomePage } from "@/pages/HomePage";
import { VehiclesPage } from "@/pages/VehiclesPage";
import { VehicleDetailPage } from "@/pages/VehicleDetailPage";
import { DealersPage } from "@/pages/DealersPage";
import { DealerDetailPage } from "@/pages/DealerDetailPage";
import { ComparePage } from "@/pages/ComparePage";
import { FinancingPage } from "@/pages/FinancingPage";
import { AiPage } from "@/pages/AiPage";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { DealerRegisterPage } from "@/pages/DealerRegisterPage";
import { AccountPage } from "@/pages/AccountPage";
import { FavoritesPage } from "@/pages/FavoritesPage";
import { DealerPortalPage } from "@/pages/DealerPortalPage";
import { AdminPage } from "@/pages/AdminPage";
import { LegalPage } from "@/pages/LegalPage";
import { NotFoundPage } from "@/pages/NotFoundPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <CompareProvider>
            <ToastProvider>
              <Routes>
                <Route element={<Layout />}>
                  <Route index element={<HomePage />} />
                  <Route path="fahrzeuge" element={<VehiclesPage />} />
                  <Route path="fahrzeuge/:vehicleId" element={<VehicleDetailPage />} />
                  <Route path="haendler" element={<DealersPage />} />
                  <Route path="haendler/:slug" element={<DealerDetailPage />} />
                  <Route path="vergleich" element={<ComparePage />} />
                  <Route path="finanzierung" element={<FinancingPage />} />
                  <Route path="ai" element={<AiPage />} />
                  <Route path="anmelden" element={<LoginPage />} />
                  <Route path="registrieren" element={<RegisterPage />} />
                  <Route path="haendler-registrieren" element={<DealerRegisterPage />} />
                  <Route
                    path="merkliste"
                    element={
                      <ProtectedRoute>
                        <FavoritesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="konto"
                    element={
                      <ProtectedRoute>
                        <AccountPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="haendler-portal/*"
                    element={
                      <ProtectedRoute roles={["dealer", "admin"]}>
                        <DealerPortalPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="admin/*"
                    element={
                      <ProtectedRoute roles={["admin"]}>
                        <AdminPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="faq" element={<LegalPage page="faq" />} />
                  <Route path="impressum" element={<LegalPage page="impressum" />} />
                  <Route path="datenschutz" element={<LegalPage page="datenschutz" />} />
                  <Route path="agb" element={<LegalPage page="agb" />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </ToastProvider>
          </CompareProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
