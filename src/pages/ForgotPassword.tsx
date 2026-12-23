import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import { Field } from "../components/ui";
import { useI18n } from "../i18n";
import { api } from "../lib/api";

export default function ForgotPassword() {
  const { t } = useI18n();
  const { state } = useLocation();
  const [email, setEmail] = useState((state as { email?: string } | null)?.email ?? "");
  const [sent, setSent] = useState(false);
  const back = <Link className="underline text-primary-700" to="/login" state={state}>{t("Back to sign in")}</Link>;

  if (sent) {
    return (
      <div className="max-w-md mx-auto py-8">
        <h1 className="font-display text-4xl font-semibold mb-6">{t("Check your email")}</h1>
        <div className="card p-6 space-y-3" role="status">
          <p>{t("If {email} has an account, we have sent it a link to choose a new password. The link works for 30 minutes.", { email })}</p>
          <p className="text-neutral-600">{t("Nothing after a few minutes? Look in your spam folder and check the address.")}</p>
        </div>
        <p className="mt-4 text-center">{back}</p>
      </div>
    );
  }
  return (
    <AuthForm title={t("Forgot your password?")} action={t("Send the link")} onSubmit={() => api("/auth/forgot-password", "POST", { email })} onDone={() => setSent(true)} below={back}>
      <p>{t("Enter your email and we will send you a link to choose a new password.")}</p>
      <Field label={t("Email")} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
    </AuthForm>
  );
}
