import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CompareBar } from "@/components/layout/CompareBar";
import { cn } from "@/lib/utils";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

export function Layout() {
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  const isLogin = pathname === "/anmelden";

  return (
    <div className="flex min-h-screen flex-col bg-light">
      <ScrollToTop />
      <Navbar />
      <main className={cn("flex-1", !isHome && "pt-20")}>
        <Outlet />
      </main>
      {!isLogin && <Footer />}
      <CompareBar />
    </div>
  );
}
