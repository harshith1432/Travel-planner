import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import { Field } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n";

export default function Login() {
  const { t } = useI18n();
  const { login } = useAuth();
  const { state } = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <AuthForm title={t("Sign in")} action={t("Sign in")} onSubmit={() => login(email, password)} below={<>{t("New here?")} <Link className="underline text-primary-700" to="/signup" state={state}>{t("Create an account")}</Link></>}>
      <Field label={t("Email")} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <Field label={t("Password")} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <p className="text-right"><Link className="underline text-primary-700" to="/forgot-password" state={{ ...state, email }}>{t("Forgot your password?")}</Link></p>
    </AuthForm>
  );
}
