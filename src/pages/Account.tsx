import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useToaster } from "../components/Toaster";
import { Button, Field, Section, Select } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useI18n, type Language } from "../i18n";
import { api } from "../lib/api";

export default function Account() {
  const { t } = useI18n();
  const { user, updateUser, logout, forget } = useAuth();
  const { toast } = useToaster();
  const navigate = useNavigate();
  const [name, setName] = useState(user!.name);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const attempt = async (work: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    try {
      await work();
      if (done) toast({ type: "success", title: done });
      return true;
    } catch (err) {
      toast({ type: "error", title: t("That did not work"), message: t((err as Error).message) });
      return false;
    } finally {
      setBusy(false);
    }
  };
  const remove = async (event: FormEvent) => {
    event.preventDefault();
    if (!(await attempt(() => api("/account", "DELETE", { password })))) return;
    await forget();
    navigate("/");
  };
  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <h1 className="font-display text-4xl font-semibold">{t("Account")}</h1>
      <Section title={t("About you")} action={<Button busy={busy} onClick={() => attempt(logout)}>{t("Sign out")}</Button>}>
        <p className="text-neutral-600 mb-4">{user!.email}</p>
        <form className="grid sm:grid-cols-2 gap-4 items-end" onSubmit={(e) => { e.preventDefault(); void attempt(() => updateUser({ name }), t("Saved")); }}>
          <Field label={t("Name")} required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" busy={busy}>{t("Save")}</Button>
          <Select label={t("Language")} value={user!.language} onChange={(e) => attempt(() => updateUser({ language: e.target.value as Language }))} options={[["en", "English"], ["hi", "हिन्दी"]]} />
        </form>
      </Section>
      <Section title={t("Your data")}>
        <p className="mb-3">{t("Download everything we store about you as a file.")}</p>
        <a className="btn btn-secondary" href="/api/account/export" download>{t("Download my data")}</a>
      </Section>
      <Section title={t("Delete account")}>
        <p className="mb-3">{t("This deletes your account and every trip you made, also for the people you shared them with. On other people's trips only your amounts stay, without your name. It cannot be undone.")}</p>
        <form className="grid sm:grid-cols-2 gap-4 items-end" onSubmit={remove}>
          <Field label={t("Password")} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" kind="danger" busy={busy}>{t("Delete my account")}</Button>
        </form>
      </Section>
    </div>
  );
}
