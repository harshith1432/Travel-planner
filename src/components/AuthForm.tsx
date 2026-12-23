import { useState, type FormEvent, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useI18n } from "../i18n";
import { CoverPhoto } from "./Photo";
import { Button } from "./ui";

/** The frame around the sign-in and sign-up forms. Afterwards people go back to where they were heading, unless onDone says otherwise. */
export default function AuthForm({ title, action, onSubmit, onDone, children, below }: { title: string; action: string; onSubmit: () => Promise<unknown>; onDone?: () => void; children: ReactNode; below: ReactNode }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/dashboard";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSubmit();
      if (onDone) onDone();
      else navigate(from, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="card overflow-hidden max-w-5xl mx-auto grid lg:grid-cols-2">
      <div className="relative hidden lg:block isolate">
        <CoverPhoto destination="Udaipur" eager className="absolute inset-0 w-full h-full -z-20" />
        <div className="shade absolute inset-0 -z-10" />
        <p className="on-photo font-display text-3xl font-semibold leading-tight absolute bottom-0 p-10 text-balance">{t("Plan a trip in India that fits your days and your budget")}</p>
      </div>
      <div className="p-6 sm:p-12 lg:py-20">
        <h1 className="font-display text-4xl font-semibold mb-6">{title}</h1>
        <form onSubmit={submit} className="space-y-4">
          {children}
          {error && <p className="error-text" role="alert">{t(error)}</p>}
          <Button type="submit" kind="primary" className="w-full" busy={busy}>{action}</Button>
        </form>
        <p className="mt-6">{below}</p>
      </div>
    </div>
  );
}
