import { useLocale } from '../i18n';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowIcon } from './Icons';
import { CONTACT_EMAIL, ContactLinks } from './ContactLinks';
import { ThreadSculpture } from './thread/ThreadSculpture';
import { useSound } from '../audio/SoundProvider';
import './ClosingStory.css';
import './RivenContact.css';

const reducedQuery = '(prefers-reduced-motion: reduce)';
const readReduced = () => window.matchMedia(reducedQuery).matches;
const subscribeReduced = (notify: () => void) => {
  const query = window.matchMedia(reducedQuery);
  if (typeof query.addEventListener === 'function') {
    query.addEventListener('change', notify);
    return () => query.removeEventListener('change', notify);
  }
  query.addListener(notify);
  return () => query.removeListener(notify);
};

export function Contact({ onReady }: { onReady?: () => void }) {
  const { t } = useLocale();
  const root = useRef<HTMLElement>(null);
  const horizon = useRef<HTMLImageElement>(null);
  const [horizonReady, setHorizonReady] = useState(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copying' | 'copied' | 'error'>('idle');
  const reduced = useSyncExternalStore(subscribeReduced, readReduced, () => true);
  const { scrollYProgress } = useScroll({ target: root, offset: ['start end', 'start start'] });
  const progress = useTransform(scrollYProgress, [0, 1], [1, 0]);
  const approach = useTransform(scrollYProgress, [.12, .78], [.72, 1]);
  const { playSound } = useSound();

  useEffect(() => {
    const image = horizon.current;
    const scene = root.current;
    if (!image || !scene) return;
    let disposed = false;
    let observer: IntersectionObserver | undefined;
    // Never swap the scenery in front of someone landing directly on Contact.
    // A late or missing optional backdrop leaves a complete, painted horizon.
    void image.decode().then(() => {
      if (disposed) return;
      const bounds = scene.getBoundingClientRect();
      if (document.documentElement.dataset.siteLoading === 'true' || bounds.top >= window.innerHeight || bounds.bottom <= 0) {
        setHorizonReady(true);
      } else if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(([entry]) => {
          if (!disposed && entry && !entry.isIntersecting) {
            setHorizonReady(true);
            observer?.disconnect();
          }
        });
        observer.observe(scene);
      }
    }).catch(() => {});
    return () => { disposed = true; observer?.disconnect(); };
  }, []);

  useEffect(() => {
    if (copyStatus !== 'copied') return;
    const timer = window.setTimeout(() => setCopyStatus('idle'), 3000);
    return () => window.clearTimeout(timer);
  }, [copyStatus]);

  const copyEmail = async () => {
    setCopyStatus('copying');
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopyStatus('copied');
      playSound('contact');
    } catch {
      setCopyStatus('error');
    }
  };

  return (
    <footer className="closing-story riven-departure" id="contact" ref={root}>
      <div className="departure-horizon" aria-hidden="true">
        <img alt="" decoding="async" fetchPriority="low" ref={horizon} data-ready={horizonReady}
          src="/riven-orbit/orbit-departure.webp" />
      </div>
      <div className="letter-stage">
        <motion.div className="letter-art" aria-hidden="true" style={reduced ? {} : { opacity: approach }}>
          <div className="departure-plate">
            <span className="departure-index">{t("FIG. 06", "РИС. 06")} <i>/</i> {t("LANCER · DEPARTURE", "LANCER · ВЫЛЕТ")}</span>
            <svg className="departure-orbits" viewBox="0 0 400 400" fill="none" aria-hidden="true" focusable="false">
              <g stroke="currentColor" strokeWidth=".8">
                <circle cx="200" cy="200" r="176" strokeDasharray="507 54 158 389" transform="rotate(25 200 200)" />
                <circle cx="200" cy="200" r="164" strokeDasharray="385 42 33 571" transform="rotate(106 200 200)" />
                <path d="M24 197v6m173-179h6m173 173v6m-179 173h6" />
              </g>
            </svg>
          </div>
          <ThreadSculpture framing="closing" onReady={onReady} progress={progress} reduced={reduced} />
        </motion.div>
        <div className="letter-copy">
          <p className="letter-label">{t("Contact", "Контакты")} <span /> {t("Baku, Azerbaijan", "Баку, Азербайджан")}</p>
          <h2>{t("Let’s talk.", "Напишите.")}</h2>
          <p className="letter-invite">{t("Looking for a developer who works with React and Python? Tell me about your project.", "Ищете разработчика, который работает с React и Python? Расскажите мне о своём проекте.")}</p>
          <div className="letter-send">
            <a aria-label={t("Email Kamil Kerimov", "Написать Камилю Керимову")} href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}<ArrowIcon /></a>
            <button aria-label={t("Copy email address", "Скопировать электронный адрес")} data-copied={copyStatus === 'copied'} aria-busy={copyStatus === 'copying'}
              onClick={copyEmail} type="button" title={t("Copy email address", "Скопировать электронный адрес")}>
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round">
                <g><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M15 5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h1" /></g>
                <path strokeLinecap="round" d="m5 12 4 4L19 6" />
              </svg>
            </button>
            <span role="status">{copyStatus === 'copied' ? t('Email copied.', 'Адрес скопирован.') : copyStatus === 'error' ? t('Select the email address to copy it.', 'Выделите адрес и скопируйте его.') : ''}</span>
          </div>
        </div>
        <ContactLinks />
      </div>
    </footer>
  );
}
