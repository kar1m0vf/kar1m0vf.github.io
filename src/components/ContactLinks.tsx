import { useLocale, localizedHref } from '../i18n';
import { ArrowIcon, ArrowUpIcon } from './Icons';

export const CONTACT_EMAIL = 'hello@kamilkerimov.com';

export function ContactLinks({ topHref = '#top' }: { topHref?: string }) {
  const { locale, t } = useLocale();
  return (
    <div className="letter-foot">
      <nav aria-label={t("Professional profiles", "Профессиональные профили")}>
        <a href="https://t.me/kar1m0vf" rel="noreferrer" target="_blank">Telegram<ArrowIcon /></a>
        <a href="https://github.com/kar1m0vf" rel="noreferrer" target="_blank">GitHub<ArrowIcon /></a>
        <a href="https://www.linkedin.com/in/kamil-kerimov/" rel="noreferrer" target="_blank">LinkedIn<ArrowIcon /></a>
        <a aria-label={t("Ask for my résumé", "Запросить моё резюме")} href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t("Could you send me your résumé?", "Можно получить ваше резюме?"))}`}>{t("Résumé", "Резюме")}<ArrowIcon /></a>
      </nav>
      <div className="letter-mark">{t("Kamil Kerimov", "Камиль Керимов")} <span>© 2026</span></div>
      <a href={localizedHref(topHref, locale)}>{t("Back to top", "Наверх")}<ArrowUpIcon /></a>
    </div>
  );
}
