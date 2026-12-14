import { useSound } from '../audio/SoundProvider';
import { motion, useReducedMotion } from 'motion/react';
import type { SiteSectionId } from '../data/siteSections';
import { ArrowIcon } from './Icons';

const navigation = [
  { label: 'Work', href: '#work' },
  { label: 'About', href: '#journey' },
  { label: 'Demos', href: '#raceflow' },
  { label: 'Contact', href: '#contact' },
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

export function Header({ activeSection }: { activeSection: SiteSectionId }) {
  const { musicEnabled, toggleMusic } = useSound();
  const reducedMotion = useReducedMotion();
  const activeHref = navigationBySection[activeSection];

  return (
    <header className="site-header">
      <a aria-label="Kamil Kerimov — home" className="wordmark" href="#top">Kamil Kerimov</a>
      <nav aria-label="Primary navigation" className="site-nav" id="primary-navigation">
        {navigation.map(item => (
          <a aria-current={activeHref === item.href ? 'location' : undefined} href={item.href} key={item.href}>
            {item.label}
            {activeHref === item.href && (
              <motion.span aria-hidden="true" className="site-nav__active-line" initial={false}
                layoutId="primary-navigation-active-line"
                transition={{ duration: reducedMotion ? 0 : .38, ease: [.22, 1, .36, 1] }} />
            )}
          </a>
        ))}
      </nav>
      <div className="site-header__actions">
        <button type="button" className="soundtrack" aria-label="Background music" aria-pressed={musicEnabled}
          onClick={toggleMusic} title={musicEnabled ? 'Pause the music' : 'Play ambient music'}>
          <span aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
        </button>
        <a className="header-cta" href="#contact">Let’s talk <ArrowIcon /></a>
      </div>
    </header>
  );
}
