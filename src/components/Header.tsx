import { Link, useLocation } from "react-router-dom";
import { Compass, LogOut, User, Menu, X, ChevronDown } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useState, useRef, useEffect } from "react";

interface HeaderProps {
  showBack?: boolean;
  backHref?: string;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export default function Header({
  showBack = false,
  backHref = "/dashboard",
  title,
  subtitle,
  actions,
}: HeaderProps) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isDashboard = location.pathname === "/dashboard";
  const isTripWorkspace = location.pathname.startsWith("/trips/");

  return (
    <header
      className="sticky top-0 z-50 bg-surface/80 backdrop-blur-xl border-b border-neutral-200"
      style={{ height: "var(--header-height)" }}
      role="banner"
    >
      <div
        className="container-page flex h-full items-center justify-between gap-4"
        style={{ maxWidth: "90rem" }}
      >
        {/* Left: Brand + Back/Title */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {showBack && (
            <Link
              to={backHref}
              className="btn btn-ghost btn-sm p-2 rounded-xl -ml-1"
              aria-label="Go back"
            >
              <ChevronDown className="w-5 h-5 rotate-180" />
            </Link>
          )}

          <Link
            to={isDashboard || isTripWorkspace ? "/dashboard" : "/"}
            className="flex items-center gap-2.5 shrink-0"
            aria-label={isDashboard || isTripWorkspace ? "Dashboard" : "Travel Saathi Home"}
          >
            <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-semibold text-neutral-900 hidden sm:inline">
              Travel Saathi
            </span>
          </Link>

          {(title || subtitle) && !showBack && (
            <div className="hidden md:block border-l border-neutral-200 pl-4 ml-2">
              {title && (
                <h1 className="font-display font-semibold text-neutral-900 text-lg truncate">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="text-sm text-neutral-500 truncate">{subtitle}</p>
              )}
            </div>
          )}
        </div>

        {/* Right: Actions + User Menu */}
        <div className="flex items-center gap-2 shrink-0">
          {actions}

          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="btn btn-ghost btn-sm gap-2 pr-3 pl-3 rounded-xl"
              aria-expanded={userMenuOpen}
              aria-haspopup="true"
              aria-label="User menu"
            >
              <div className="w-8 h-8 rounded-xl bg-primary-100 flex items-center justify-center shrink-0">
                <User className="w-4.5 h-4.5 text-primary-600" />
              </div>
              <span className="hidden sm:inline font-medium text-neutral-700">
                {user?.name?.split(" ")[0] || "User"}
              </span>
              <ChevronDown className="w-4 h-4 text-neutral-400 hidden sm:inline" />
            </button>

            {userMenuOpen && (
              <div
                className="absolute right-0 mt-2 w-56 bg-surface border border-neutral-200 rounded-2xl shadow-xl overflow-hidden animate-scale-in"
                role="menu"
              >
                <div className="px-4 py-3 border-b border-neutral-100">
                  <p className="font-medium text-neutral-900 text-sm">{user?.name}</p>
                  <p className="text-xs text-neutral-500 truncate mt-0.5">{user?.email}</p>
                </div>
                <Link
                  to="/dashboard"
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50"
                  role="menuitem"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center">
                    <Compass className="w-4.5 h-4.5 text-neutral-600" />
                  </div>
                  Dashboard
                </Link>
                <hr className="divider my-1" />
                <button
                  onClick={() => logout()}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-danger-600 hover:bg-danger-50"
                  role="menuitem"
                >
                  <div className="w-8 h-8 rounded-lg bg-danger-50 flex items-center justify-center">
                    <LogOut className="w-4.5 h-4.5" />
                  </div>
                  Sign out
                </button>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="btn btn-ghost btn-sm p-2 rounded-xl md:hidden"
            aria-expanded={mobileMenuOpen}
            aria-label="Open menu"
            ref={mobileMenuRef}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div
          className="md:hidden border-t border-neutral-200 bg-surface animate-in"
          style={{ animationName: "slideDown" }}
        >
          <nav className="container-page py-4 space-y-2">
            <Link
              to="/dashboard"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-neutral-700 hover:bg-neutral-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Compass className="w-5 h-5 text-primary-600" />
              Dashboard
            </Link>
            <Link
              to="/trips/new"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-neutral-700 hover:bg-neutral-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Compass className="w-5 h-5 text-primary-600" />
              Plan New Trip
            </Link>
            <hr className="divider my-2" />
            <button
              onClick={() => { logout(); setMobileMenuOpen(false); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-danger-600 hover:bg-danger-50"
            >
              <LogOut className="w-5 h-5" />
              Sign Out
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}