import { useSound } from '../audio/SoundProvider';
import { motion, useReducedMotion } from 'motion/react';
import type { SiteSectionId } from '../data/siteSections';
import { workIndexPath, type Work } from '../data/work';
import { ArrowIcon } from './Icons';
import { localizedHref, useLocale } from '../i18n';
import { LanguagePicker } from './LanguagePicker';
import { monogramFace } from './monogramFace';

const navigation = [
  { label: 'Work', ru: 'Проекты', href: '#work' },
  { label: 'About', ru: 'Обо мне', href: '#journey' },
  { label: 'Demos', ru: 'Демо', href: '#raceflow' },
  { label: 'Contact', ru: 'Контакты', href: '#contact' },
] as const;

const navigationBySection: Record<SiteSectionId, (typeof navigation)[number]['href'] | null> = {
  top: null,
  work: '#work',
  raceflow: '#raceflow',
  abb: '#raceflow',
  shadowops: '#raceflow',
  nar: '#raceflow',
  trendyol: '#raceflow',
  blaster: '#raceflow',
  journey: '#journey',
  contact: '#contact',
};

interface HeaderProps {
  activeSection: SiteSectionId;
  project?: Work | undefined;
}

export function Header({ activeSection, project }: HeaderProps) {
  const { musicEnabled, toggleMusic } = useSound();
  return <HeaderFrame activeSection={activeSection} project={project} music={{ enabled: musicEnabled, toggle: toggleMusic }} />;
}

export function HeaderFrame({ activeSection, project, music }: HeaderProps & {
  music?: { enabled: boolean; toggle: () => void };
}) {
  const { locale, t } = useLocale();
  const reducedMotion = useReducedMotion();
  const activeHref = navigationBySection[activeSection];
  const href = (hash: string) => project ? localizedHref(hash === '#work' ? workIndexPath(project) : '/' + hash, locale) : hash;

  return (
    <header className="site-header">
      <a aria-label={t('Kamil Kerimov — home', 'Камиль Керимов: на главную')} className="wordmark" href={href('#top')}><svg aria-hidden="true" focusable="false" className="wordmark__mark" viewBox="0 0 322 332"><path d={monogramFace} fill="currentColor" /></svg>Kamil Kerimov</a>
      <nav aria-label={t('Primary navigation', 'Основная навигация')} className="site-nav" id="primary-navigation">
        {navigation.map(item => (
          <a aria-current={activeHref === item.href ? 'location' : undefined} href={href(item.href)} key={item.href}>
            {t(item.label, item.ru)}
            {activeHref === item.href && (
              <motion.span aria-hidden="true" className="site-nav__active-line" initial={false}
                layoutId="primary-navigation-active-line"
                transition={{ duration: reducedMotion ? 0 : .38, ease: [.22, 1, .36, 1] }} />
            )}
          </a>
        ))}
      </nav>
      <div className="site-header__actions">
        {music && <LanguagePicker placement="header" project={project} />}
        {music && (
          <button type="button" className="soundtrack" aria-label={t('Background music', 'Фоновая музыка')} aria-pressed={music.enabled}
            onClick={music.toggle} title={music.enabled ? t('Pause the music', 'Приостановить музыку') : t('Play ambient music', 'Включить фоновую музыку')}>
            <span aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
          </button>
        )}
        <a className="header-cta" href={href('#contact')}>{t('Let’s talk', 'Связаться')} <ArrowIcon /></a>
      </div>
    </header>
  );
}
