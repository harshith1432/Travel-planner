import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useToaster } from "../components/Toaster";
import { Button, Failure, Loading, Section, Select } from "../components/ui";
import { useI18n } from "../i18n";
import { api } from "../lib/api";

interface Invitation {
  destination: string;
  startDate: string | null;
  durationDays: number;
  invitedBy: string;
  guests: { id: string; name: string }[];
}

export default function Invite() {
  const { t, date } = useI18n();
  const { toast } = useToaster();
  const { token } = useParams();
  const navigate = useNavigate();
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [guestId, setGuestId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    setError("");
    api<Invitation>(`/public/invites/${token}`).then(setInvitation).catch((err: Error) => setError(err.message));
  }, [token]);
  useEffect(load, [load]);
  const join = async () => {
    setBusy(true);
    try {
      const { tripId } = await api<{ tripId: string }>(`/public/invites/${token}/join`, "POST", { guestId: guestId || null });
      navigate(`/trips/${tripId}?tab=group`, { replace: true });
    } catch (err) {
      toast({ type: "error", title: t("You have not joined yet"), message: t((err as Error).message) });
      setBusy(false);
    }
  };
  if (error) return <Failure message={error} onRetry={load} />;
  if (!invitation) return <Loading />;
  return (
    <div className="max-w-lg mx-auto">
      <Section title={t("Join the trip to {place}", { place: invitation.destination })}>
        <p className="mb-4">{t("{name} invites you.", { name: invitation.invitedBy })} {invitation.startDate && `${date(invitation.startDate)}, `}{t("{n} days", { n: invitation.durationDays })}. {t("The others will see your name.")}</p>
        {invitation.guests.length > 0 && <Select className="mb-4" label={t("Are you already on the list?")} value={guestId} onChange={(e) => setGuestId(e.target.value)} options={[["", t("No, add me")], ...invitation.guests.map((g) => [g.id, g.name] as const)]} />}
        <Button kind="primary" busy={busy} onClick={join}>{t("Join")}</Button>
      </Section>
    </div>
  );
}
