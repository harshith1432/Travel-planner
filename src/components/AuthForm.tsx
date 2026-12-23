import { useState, type FormEvent, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useI18n } from "../i18n";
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
    <div className="max-w-md mx-auto py-8">
      <h1 className="font-display text-2xl font-semibold mb-6">{title}</h1>
      <form onSubmit={submit} className="card p-6 space-y-4">
        {children}
        {error && <p className="error-text" role="alert">{t(error)}</p>}
        <Button type="submit" kind="primary" className="w-full" busy={busy}>{action}</Button>
      </form>
      <p className="mt-4 text-center">{below}</p>
    </div>
  );
}
