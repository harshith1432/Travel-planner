import { useEffect } from "react";
import { CircleHelp, Compass, Map, UserRound } from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n";
import { useToaster } from "./Toaster";

export default function Layout() {
  const { t, language, setLanguage } = useI18n();
  const { user, updateUser } = useAuth();
  const { toast } = useToaster();
  const { pathname } = useLocation();
  const isLanding = pathname === "/";
  useEffect(() => {
    // In braces: newer browsers return a promise here, which React would take for a clean-up function.
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  const link = ({ isActive }: { isActive: boolean }) => `flex items-center min-h-11 px-2.5 sm:px-3 rounded-lg hover:bg-neutral-50 ${isActive ? "text-primary-700 font-semibold" : "text-neutral-600"}`;
  // On a phone the words make room for icons, so the menu stays on one line.
  const item = (Icon: typeof Map, text: string) => (
    <>
      <Icon className="w-5 h-5 sm:hidden" aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">{text}</span>
    </>
  );

  const switchLanguage = () => {
    const next = language === "en" ? "hi" : "en";
    setLanguage(next);
    if (user) updateUser({ language: next }).catch((err: Error) => toast({ type: "warning", title: t("The language is saved on this device only."), message: t(err.message) }));
  };

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main-content" className="skip-link">{t("Skip to main content")}</a>
      <header className="no-print sticky top-0 z-40 bg-surface border-b border-neutral-100">
        <div className="container-page flex items-center justify-between gap-x-3 h-16">
          <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2 font-display font-semibold text-xl text-neutral-900 whitespace-nowrap">
            <Compass className="w-7 h-7 text-primary-600" aria-hidden="true" />
            Travel Saathi
          </Link>
          <nav aria-label={t("Main menu")} className="flex items-center text-sm">
            {user && <NavLink to="/dashboard" className={link}>{item(Map, t("My trips"))}</NavLink>}
            <NavLink to="/help" className={link}>{item(CircleHelp, t("Help"))}</NavLink>
            <button type="button" onClick={switchLanguage} className="min-h-11 px-2.5 sm:px-3 rounded-lg hover:bg-neutral-50 text-neutral-600" lang={language === "en" ? "hi" : "en"}>
              {language === "en" ? "हिन्दी" : "English"}
            </button>
            {user ? <NavLink to="/account" className={link}>{item(UserRound, t("Account"))}</NavLink> : <Link to="/login" className="btn btn-primary btn-sm min-h-10 ml-1">{t("Sign in")}</Link>}
          </nav>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className={`flex-1 outline-none ${isLanding ? "" : "container-page py-6 sm:py-8"}`}>
        <Outlet />
      </main>
      <footer className="no-print bg-primary-950 text-primary-100 text-sm">
        <div className="container-page py-10 flex flex-wrap items-start justify-between gap-8">
          <div className="max-w-sm">
            <p className="font-display font-semibold text-lg text-white mb-1">Travel Saathi</p>
            <p>{t("Plan a trip in India that fits your days and your budget")}</p>
          </div>
          <ul className="sm:flex gap-x-8">
            {[["/help", t("Emergency numbers and phrases")], ["/privacy", t("Privacy")], ["/photo-credits", t("Photo credits")]].map(([to, text]) => <li key={to}><Link to={to} className="inline-block py-2 underline underline-offset-4 hover:text-white">{text}</Link></li>)}
          </ul>
        </div>
      </footer>
    </div>
  );
}
