import { useEffect } from "react";
import { Languages } from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n";
import Header from "./Header";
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

  const switchLanguage = () => {
    const next = language === "en" ? "hi" : "en";
    setLanguage(next);
    if (user) updateUser({ language: next }).catch((err: Error) => toast({ type: "warning", title: t("The language is saved on this device only."), message: t(err.message) }));
  };

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main-content" className="skip-link">{t("Skip to main content")}</a>
      <Header />
      <main id="main-content" tabIndex={-1} className={`flex-1 outline-none ${isLanding ? "" : "container-page py-6 sm:py-8 print:p-0 print:max-w-none"}`}>
        <Outlet />
      </main>
      <footer className="no-print bg-primary-950 text-primary-100 text-sm">
        <div className="container-page py-10 flex flex-wrap items-start justify-between gap-8">
          <div className="max-w-sm">
            <p className="font-display font-semibold text-lg text-white mb-1">Travel Saathi</p>
            <p>{t("Plan a trip in India that fits your days and your budget")}</p>
            {/* Signed-in people also find this in their account. Everyone else has only this one. */}
            <button type="button" onClick={switchLanguage} lang={language === "en" ? "hi" : "en"} className="flex items-center gap-2 min-h-11 mt-2 underline underline-offset-4 hover:text-white">
              <Languages className="w-4 h-4" aria-hidden="true" />{language === "en" ? "हिन्दी में देखें" : "View in English"}
            </button>
          </div>
          <ul className="sm:flex gap-x-8">
            {[["/help", t("Emergency numbers and phrases")], ["/privacy", t("Privacy")], ["/photo-credits", t("Photo credits")]].map(([to, text]) => <li key={to}><Link to={to} className="inline-block py-2 underline underline-offset-4 hover:text-white">{text}</Link></li>)}
          </ul>
        </div>
      </footer>
    </div>
  );
}
