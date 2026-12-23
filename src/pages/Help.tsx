import Emergency from "../components/Emergency";
import PhraseCards from "../components/PhraseCards";
import { useI18n } from "../i18n";

export default function Help() {
  const { t } = useI18n();
  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <h1 className="font-display text-2xl font-semibold">{t("Help")}</h1>
      <Emergency />
      <PhraseCards />
    </div>
  );
}
