import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import { Field } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n";

export default function Signup() {
  const { t } = useI18n();
  const { signup } = useAuth();
  const { state } = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <AuthForm title={t("Create an account")} action={t("Create an account")} onSubmit={() => signup(name, email, password)} below={<>{t("Already have an account?")} <Link className="underline text-primary-700" to="/login" state={state}>{t("Sign in")}</Link></>}>
      <Field label={t("Name")} autoComplete="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
      <Field label={t("Email")} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <Field label={t("Password")} hint={t("At least 8 characters")} type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
      <p className="text-sm text-neutral-600"><Link to="/privacy" className="underline">{t("What we store about you")}</Link></p>
    </AuthForm>
  );
}
