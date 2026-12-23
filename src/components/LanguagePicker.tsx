import { useRef, useState } from 'react';
import { useLocale } from '../i18n';
import { prepareRussianFonts } from '../i18n/fonts';

const languages = [
  { value: 'en', name: 'English', code: 'EN' },
  { value: 'ru', name: 'Русский', code: 'RU' },
] as const;

/** Autonyms stay recognizable even when the rest of the interface is unfamiliar. */
export function LanguagePicker({ placement }: { placement: 'header' | 'menu' }) {
  const { locale, setLocale, t } = useLocale();
  const [pending, setPending] = useState(false);
  const request = useRef(0);
  const select = async (value: 'en' | 'ru') => {
    const id = ++request.current;
    if (value === 'ru' && locale !== 'ru') {
      setPending(true);
      await prepareRussianFonts();
    }
    if (id !== request.current) return;
    setPending(false);
    setLocale(value);
  };
  return (
    <div className={`language-picker language-picker--${placement}`}
      role="group" aria-busy={pending || undefined} aria-label={t('Site language', 'Язык сайта')}>
      <div className="language-picker__choices">
        {languages.map(({ value, name, code }) => (
          <button aria-label={name} aria-pressed={locale === value} key={value} lang={value}
            onPointerEnter={() => { if (value === 'ru') void prepareRussianFonts(); }}
            onFocus={() => { if (value === 'ru') void prepareRussianFonts(); }}
            onClick={() => void select(value)} title={name} type="button">
            <span aria-hidden="true">{code}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
