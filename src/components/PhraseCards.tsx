import { Volume2 } from "lucide-react";
import { PHRASES } from "../content/phrases";
import { msg, useI18n } from "../i18n";
import { Section } from "./ui";

const TOPICS = { food: msg("Food"), health: msg("Health"), travel: msg("Getting around"), help: msg("Help") };

export default function PhraseCards() {
  const { t } = useI18n();
  const canSpeak = "speechSynthesis" in window;
  const speak = (text: string) => {
    speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "hi-IN";
    speech.rate = 0.85;
    speechSynthesis.speak(speech);
  };
  return (
    <Section title={t("Phrases to show or say")}>
      <p className="text-sm text-neutral-600 mb-4">{t("Hindi is widely understood in the north, less in the south and north-east. A native speaker has not checked these cards yet.")}</p>
      {PHRASES.map(({ topic, phrases }) => (
        <details key={topic} className="border-t border-neutral-100 py-2">
          <summary className="cursor-pointer font-semibold py-1">{t(TOPICS[topic])}</summary>
          <ul className="space-y-3 mt-2">
            {phrases.map((p) => (
              <li key={p.english} className="bg-neutral-50 rounded-xl p-4 flex justify-between gap-3">
                <span>
                  <span lang="hi" className="block text-2xl font-semibold">{p.hindi}</span>
                  <span lang="hi-Latn" className="block text-neutral-600">{p.roman}</span>
                  <span lang="en" className="block text-sm text-neutral-500">{p.english}</span>
                </span>
                {canSpeak && <button type="button" className="p-3 self-start rounded-lg hover:bg-neutral-100" onClick={() => speak(p.hindi)} aria-label={t("Say it: {text}", { text: p.english })}><Volume2 className="w-6 h-6" /></button>}
              </li>
            ))}
          </ul>
        </details>
      ))}
    </Section>
  );
}
