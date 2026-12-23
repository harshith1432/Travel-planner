import { useEffect, useState } from "react";
import { CircleHelp, Compass, Map, Plus } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { remembered, useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n";

/** The bar at the top. It lies clear on the landing page's photo, and turns white once people scroll. */
export default function Header() {
  const { t } = useI18n();
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 16);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const isLanding = pathname === "/";
  // The server can take a minute to wake up. New visitors see "Sign in" at once; only people who were signed in wait for the answer.
  const isSignedOut = !user && !(loading && remembered());
  const clear = isLanding && !scrolled;
  // Those two pages are already about starting a trip.
  const offersTrip = user && pathname !== "/dashboard" && pathname !== "/trips/new";
  const pill = "flex items-center gap-2 min-h-11 px-3 lg:px-4 rounded-full font-medium transition-colors";
  const quiet = clear ? "text-white hover:bg-white/15" : "text-neutral-700 hover:bg-neutral-100";
  const link = ({ isActive }: { isActive: boolean }) => `${pill} ${isActive ? "bg-primary-50 text-primary-700" : quiet}`;

  return (
    <header className={`no-print top-0 z-40 transition-colors duration-200 ${isLanding ? "fixed inset-x-0" : "sticky"} ${clear ? "bg-transparent" : "bg-surface shadow-sm"}`}>
      <div className="container-page flex items-center justify-between gap-3 h-18">
        <Link to={user ? "/dashboard" : "/"} className={`flex items-center gap-2.5 font-display font-semibold text-xl sm:text-2xl whitespace-nowrap ${clear ? "text-white" : "text-neutral-900"}`}>
          <span className={`w-10 h-10 rounded-xl flex items-center justify-center max-[22rem]:hidden ${clear ? "bg-white text-primary-700" : "bg-primary-600 text-white"}`}><Compass className="w-6 h-6" aria-hidden="true" /></span>
          Travel Saathi
        </Link>
        <nav aria-label={t("Main menu")} className="flex items-center sm:gap-1 text-sm">
          {isLanding && (
            <>
              <a href="#destinations" className={`${pill} ${quiet} max-lg:hidden`}>{t("Destinations")}</a>
              <a href="#how" className={`${pill} ${quiet} max-lg:hidden`}>{t("How to use it")}</a>
            </>
          )}
          {/* On a phone the words make room for icons, so the menu stays on one line. */}
          {user && <NavLink to="/dashboard" className={link}><Map className="w-5 h-5 sm:hidden" aria-hidden="true" /><span className="max-sm:sr-only">{t("My trips")}</span></NavLink>}
          <NavLink to="/help" className={link}><CircleHelp className="w-5 h-5 sm:hidden" aria-hidden="true" /><span className="max-sm:sr-only">{t("Help")}</span></NavLink>
          {offersTrip && <Link to="/trips/new" className={`btn rounded-full min-h-11 ml-2 max-md:hidden ${clear ? "btn-secondary" : "btn-primary"}`}><Plus className="w-4 h-4" aria-hidden="true" />{t("Plan a new trip")}</Link>}
          {user && (
            <NavLink to="/account" aria-label={t("Account")} title={t("Account")} className={({ isActive }) => `w-11 h-11 ml-1 sm:ml-2 rounded-full flex items-center justify-center font-display font-semibold text-lg bg-accent-400 text-primary-950 hover:bg-accent-100 transition-colors ${isActive ? "ring-2 ring-offset-2 ring-primary-600" : ""}`}>
              {[...user.name][0]?.toLocaleUpperCase()}
            </NavLink>
          )}
          {isSignedOut && (
            <>
              <NavLink to="/login" className={(state) => `${link(state)} max-md:hidden`}>{t("Sign in")}</NavLink>
              <Link to="/signup" className={`btn rounded-full min-h-11 ml-2 max-md:hidden ${clear ? "btn-secondary" : "btn-primary"}`}>{t("Create an account")}</Link>
              <Link to="/login" className={`btn rounded-full min-h-11 ml-1 md:hidden ${clear ? "btn-secondary" : "btn-primary"}`}>{t("Sign in")}</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
