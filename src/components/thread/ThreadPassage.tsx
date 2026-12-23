import { useLocale } from '../../i18n';
import { ArrowIcon } from '../Icons';

/** Native scroll drives the shared scene. The anchor always lets a visitor skip ahead. */
export function ThreadPassage() {
  const { t } = useLocale();
  return (
    <section aria-labelledby="connections-heading" className="thread-passage" id="connections">
      <div className="thread-passage__sticky section-shell">
        <div className="thread-passage__copy">
          <h2 id="connections-heading">{t("3,000 fans.", "3 000 зрителей.")}<br /><em>{t("Two stations.", "Две станции.")}</em></h2>
          <p>{t("After the Baku Grand Prix, which way would you send the crowd?", "Гран-при в Баку закончился. К какой станции метро вы бы направили зрителей?")}</p>
        </div>
        <a className="story-link thread-passage__skip" href="#raceflow">{t("Next · Baku RaceFlow", "Далее · Baku RaceFlow")}<ArrowIcon /></a>
      </div>
    </section>
  );
}
