import {
  ChevronDown,
  GitCompareArrows,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCompare } from "@/contexts/CompareContext";
import { cn, initials, NAV_ITEMS } from "@/lib/utils";
import { Logo } from "@/components/ui/Logo";

export function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCompare();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isHome = location.pathname === "/";
  const isLogin = location.pathname === "/anmelden";
  const transparent = isLogin || (isHome && !scrolled);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        transparent
          ? "border-b border-white/10 bg-gradient-to-b from-midnight/55 to-midnight/10 backdrop-blur-sm"
          : "border-b border-white/10 bg-midnight/85 shadow-[0_10px_30px_-20px_rgba(0,0,0,0.8)] backdrop-blur-sm",
      )}
    >
      <div className="container flex h-20 items-center justify-between gap-6">
        <Logo light />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Hauptnavigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "relative rounded-sm px-3 py-2 text-[13px] font-medium transition-colors",
                  isActive ? "text-white" : "text-silver-400 hover:text-white",
                )
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  {isActive && <span className="absolute inset-x-3 -bottom-0.5 h-px bg-steel-300" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <Link
            to="/vergleich"
            className="relative hidden h-9 w-9 items-center justify-center rounded-sm text-silver-400 transition hover:bg-white/5 hover:text-white sm:flex"
            aria-label="Fahrzeugvergleich"
          >
            <GitCompareArrows className="h-[18px] w-[18px]" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-steel px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>
          <Link
            to="/merkliste"
            className="hidden h-9 w-9 items-center justify-center rounded-sm text-silver-400 transition hover:bg-white/5 hover:text-white sm:flex"
            aria-label="Merkliste"
          >
            <Heart className="h-[18px] w-[18px]" />
          </Link>

          {user ? (
            <div className="relative ml-1 hidden sm:block" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                className="flex items-center gap-2 rounded-sm border border-white/15 py-1 pl-1 pr-2.5 text-silver-300 transition hover:border-white/30 hover:text-white"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-steel/25 text-[11px] font-semibold text-white">
                  {initials(user.full_name)}
                </span>
                <span className="max-w-28 truncate text-[13px]">{user.full_name.split(" ")[0]}</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {menuOpen && (
                <div
                  className="absolute right-0 top-[calc(100%+8px)] w-56 overflow-hidden rounded-md border border-silver-500/30 bg-white py-1.5 shadow-lift animate-fade-in"
                  role="menu"
                >
                  <div className="border-b border-silver-300 px-4 pb-3 pt-2">
                    <p className="truncate text-sm font-semibold text-navy-900">{user.full_name}</p>
                    <p className="truncate text-xs text-silver-600">{user.email}</p>
                  </div>
                  <Link to="/konto" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-navy-800 hover:bg-silver-200" role="menuitem">
                    <UserIcon className="h-4 w-4 text-steel" /> Mein Konto
                  </Link>
                  <Link to="/merkliste" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-navy-800 hover:bg-silver-200" role="menuitem">
                    <Heart className="h-4 w-4 text-steel" /> Merkliste
                  </Link>
                  {user.role === "dealer" && (
                    <Link to="/haendler-portal" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-navy-800 hover:bg-silver-200" role="menuitem">
                      <LayoutDashboard className="h-4 w-4 text-steel" /> Händlerportal
                    </Link>
                  )}
                  {user.role === "admin" && (
                    <Link to="/admin" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-navy-800 hover:bg-silver-200" role="menuitem">
                      <ShieldCheck className="h-4 w-4 text-steel" /> Administration
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 border-t border-silver-300 px-4 py-2.5 text-left text-sm text-navy-800 hover:bg-silver-200"
                    role="menuitem"
                  >
                    <LogOut className="h-4 w-4 text-steel" /> Abmelden
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/anmelden"
              className="ml-1 hidden items-center gap-2 rounded-sm border border-white/25 px-4 py-2 text-[13px] font-medium text-white transition hover:border-white hover:bg-white hover:text-navy-900 sm:inline-flex"
            >
              <UserIcon className="h-4 w-4" /> Anmelden
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="ml-1 flex h-9 w-9 items-center justify-center rounded-sm text-silver-300 transition hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Menü öffnen"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-[60] bg-midnight lg:hidden">
          <div className="container flex h-20 items-center justify-between">
            <Logo light />
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-sm text-silver-300 hover:bg-white/5 hover:text-white"
              aria-label="Menü schließen"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav className="container flex flex-col gap-1 py-6" aria-label="Mobile Navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "border-b border-white/8 py-4 font-display text-xl font-semibold",
                    isActive ? "text-white" : "text-silver-400",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link to="/merkliste" className="border-b border-white/8 py-4 font-display text-xl font-semibold text-silver-400">
              Merkliste
            </Link>
            {user ? (
              <>
                <Link to="/konto" className="border-b border-white/8 py-4 font-display text-xl font-semibold text-silver-400">
                  Mein Konto
                </Link>
                {user.role === "dealer" && (
                  <Link to="/haendler-portal" className="border-b border-white/8 py-4 font-display text-xl font-semibold text-silver-400">
                    Händlerportal
                  </Link>
                )}
                {user.role === "admin" && (
                  <Link to="/admin" className="border-b border-white/8 py-4 font-display text-xl font-semibold text-silver-400">
                    Administration
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="py-4 text-left font-display text-xl font-semibold text-silver-400"
                >
                  Abmelden
                </button>
              </>
            ) : (
              <Link
                to="/anmelden"
                className="mt-6 inline-flex h-12 items-center justify-center rounded-md bg-steel px-6 text-sm font-semibold text-white"
              >
                Anmelden
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
