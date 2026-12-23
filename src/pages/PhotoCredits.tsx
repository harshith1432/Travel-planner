import { Outside } from "../components/ui";
import { PHOTOS } from "../content/photos";
import { useI18n } from "../i18n";

/** The licences of these photos ask for the name of the photographer, the licence and any changes. */
export default function PhotoCredits() {
  const { t } = useI18n();
  return (
    <article className="max-w-4xl mx-auto">
      <h1 className="font-display text-4xl font-semibold">{t("Photo credits")}</h1>
      <p className="mt-3 mb-8 text-neutral-600">{t("The photos come from Wikimedia Commons. We cropped them and made them smaller. Thank you to everyone who shared them.")}</p>
      <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
        {Object.entries(PHOTOS).map(([id, photo]) => (
          <li key={id} className="flex gap-3 text-sm min-w-0">
            <img src={`/photos/${id}${id.startsWith("cover-") ? "-small" : ""}.webp`} alt="" width={96} height={64} loading="lazy" className="w-24 h-16 object-cover rounded-lg flex-shrink-0" />
            <p className="min-w-0 [overflow-wrap:anywhere]">
              <Outside href={photo.page}>{photo.title}</Outside>
              <span className="block text-neutral-600">{photo.by}, {photo.licenceUrl ? <Outside href={photo.licenceUrl} className="underline">{photo.licence}</Outside> : photo.licence}</span>
            </p>
          </li>
        ))}
      </ul>
    </article>
  );
}
