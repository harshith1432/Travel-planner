import { Compass } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n";
import { useToaster } from "./Toaster";

export default function Layout() {
  const { t, language, setLanguage } = useI18n();
  const { user, updateUser } = useAuth();
  const { toast } = useToaster();
  const link = ({ isActive }: { isActive: boolean }) => `px-2 py-2 rounded-lg hover:bg-neutral-100 ${isActive ? "text-primary-700 font-semibold" : "text-neutral-600"}`;

  const switchLanguage = () => {
    const next = language === "en" ? "hi" : "en";
    setLanguage(next);
    if (user) updateUser({ language: next }).catch((err: Error) => toast({ type: "warning", title: t("The language is saved on this device only."), message: t(err.message) }));
  };

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main-content" className="skip-link">{t("Skip to main content")}</a>
      <header className="no-print bg-surface border-b border-neutral-200">
        <div className="container-page flex flex-wrap items-center justify-between gap-x-4 py-2">
          <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2 font-display font-semibold text-lg py-2">
            <Compass className="w-6 h-6 text-primary-600" aria-hidden="true" />
            Travel Saathi
          </Link>
          <nav aria-label={t("Main menu")} className="flex items-center gap-1 text-sm">
            {user ? (
              <>
                <NavLink to="/dashboard" className={link}>{t("My trips")}</NavLink>
                <NavLink to="/account" className={link}>{t("Account")}</NavLink>
              </>
            ) : (
              <NavLink to="/login" className={link}>{t("Sign in")}</NavLink>
            )}
            <NavLink to="/help" className={link}>{t("Help")}</NavLink>
            <button type="button" onClick={switchLanguage} className="px-2 py-2 rounded-lg hover:bg-neutral-100 text-primary-700 font-semibold" lang={language === "en" ? "hi" : "en"}>
              {language === "en" ? "हिन्दी" : "English"}
            </button>
          </nav>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="container-page py-6 flex-1 outline-none">
        <Outlet />
      </main>
      <footer className="no-print border-t border-neutral-200 text-sm text-neutral-500">
        <div className="container-page py-4 flex flex-wrap gap-x-6 gap-y-2">
          <span>Travel Saathi</span>
          <Link to="/privacy" className="underline">{t("Privacy")}</Link>
          <Link to="/help" className="underline">{t("Emergency numbers and phrases")}</Link>
        </div>
      </footer>
    </div>
  );
}
