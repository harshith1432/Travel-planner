import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Button, Failure, Loading, Section } from "../components/ui";
import { LIMITS } from "../content/messages";
import { useI18n } from "../i18n";
import { api } from "../lib/api";

/** The page a traveller's contact opens from the email. */
export default function CheckInAnswer() {
  const { t, moment } = useI18n();
  const { token } = useParams();
  const [info, setInfo] = useState<{ traveller: string; contactName: string; status: string; dueAt: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const url = `/public/check-ins/${token}`;
  const load = useCallback(() => {
    setError("");
    api<NonNullable<typeof info>>(url).then(setInfo).catch((err: Error) => setError(err.message));
  }, [url]);
  useEffect(load, [load]);
  const answer = async (agree: boolean) => {
    setBusy(true);
    try {
      const { status } = await api<{ status: string }>(`${url}/answer`, "POST", { agree });
      setInfo({ ...info!, status });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (error) return <Failure message={error} onRetry={load} />;
  if (!info) return <Loading />;
  return (
    <div className="max-w-lg mx-auto">
      <Section title={t("Be the travel contact of {name}", { name: info.traveller })}>
        <p className="mb-4">{t("If {name} has not checked in by {time}, we send you one email. You could then call them.", { name: info.traveller, time: moment(info.dueAt) })} {t(LIMITS.noContact)}</p>
        {info.status === "awaiting_contact" ? (
          <div className="flex gap-3">
            <Button kind="primary" busy={busy} onClick={() => answer(true)}>{t("Yes, I agree")}</Button>
            <Button busy={busy} onClick={() => answer(false)}>{t("No")}</Button>
          </div>
        ) : info.status === "active" ? (
          <>
            <p className="font-semibold mb-3" role="status">{t("Thank you. You are the contact.")}</p>
            <Button busy={busy} onClick={() => answer(false)}>{t("I do not want this any more")}</Button>
          </>
        ) : <p role="status">{info.status === "declined" ? t("You said no. We will not email you about this.") : t("This check-in has ended.")}</p>}
      </Section>
    </div>
  );
}
