import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import { Field } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n";

/** The page the emailed link opens. */
export default function ResetPassword() {
  const { t } = useI18n();
  const { resetPassword } = useAuth();
  const token = useLocation().hash.slice(1);
  const [password, setPassword] = useState("");
  return (
    <AuthForm title={t("Choose a new password")} action={t("Save and sign in")} onSubmit={() => resetPassword(token, password)} below={<Link className="underline text-primary-700" to="/forgot-password">{t("Send me a new link")}</Link>}>
      <Field label={t("New password")} hint={t("At least 8 characters")} type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
      <p className="text-sm text-neutral-600">{t("This signs you out on all your other devices.")}</p>
    </AuthForm>
  );
}
