import { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { KeyboardEvent } from 'react';
import type {
  ProjectMedia,
  ProjectWorld,
  TrackerHandoffState,
  TrackerSignalResult,
} from '../types';
import { useLocale } from '../i18n';
import { useSound } from '../audio/SoundProvider';
import { ArrowIcon, HeartIcon } from './Icons';
import { PriceObservatory } from './PriceObservatory';
import { ResponsiveImage } from './ResponsiveImage';
import { MediaLightbox } from './MediaLightbox';
import MiniBlaster from './blaster/MiniBlaster';

interface MediaTriggerProps {
  className?: string;
  media: ProjectMedia;
  onOpen: (trigger: HTMLButtonElement) => void;
}

function MediaTrigger({ className = '', media, onOpen }: MediaTriggerProps) {
  const { t } = useLocale();
  return (
    <button
      aria-label={t(`Open full view: ${media.alt}`, `Увеличить снимок: ${media.alt}`)}
      className={`media-shot ${className}`}
      onClick={(event) => onOpen(event.currentTarget)}
      type="button"
    >
      <ResponsiveImage media={media} />
      <span className="media-shot__caption">{media.caption}</span>
      <span aria-hidden="true" className="media-shot__open">
        {t('Full view', 'Увеличить')} <ArrowIcon />
      </span>
    </button>
  );
}

const englishStages = [
  { label: 'Shop', detail: 'Looking for a birthday cake? Start with the full menu.', next: 'Browse menu' },
  { label: 'Menu', detail: '20 items on the menu. Pick the chocolate cake to see its price.', next: 'Chocolate cake' },
  { label: 'Cake', detail: 'Chocolate cake · 1 kg', next: 'Start over' },
] as const;

const russianStages = [
  { label: 'Витрина', detail: 'Ищете торт на день рождения? Начните с меню.', next: 'Открыть меню' },
  { label: 'Меню', detail: 'В меню 20 позиций. Выберите шоколадный торт, чтобы узнать цену.', next: 'Шоколадный торт' },
  { label: 'Торт', detail: 'Шоколадный торт · 1 кг', next: 'Сначала' },
] as const;

const cakeAmounts = {
  en: new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  ru: new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
};

function NarVisual({ project }: { project: ProjectWorld }) {
  const { locale, t } = useLocale();
  const narStages = locale === 'ru' ? russianStages : englishStages;
  const { playSound } = useSound();
  const [activeIndex, setActiveIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [savedCake, setSavedCake] = useState(() => {
    try { return localStorage.getItem('portfolio:nar-favourite:v1') === 'chocolate'; } catch { return false; }
  });
  const toggleCake = () => {
    const next = !savedCake;
    playSound(next ? 'toggle-on' : 'toggle-off');
    setSavedCake(next);
    try { if (next) localStorage.setItem('portfolio:nar-favourite:v1', 'chocolate'); else localStorage.removeItem('portfolio:nar-favourite:v1'); } catch { /* The demo also works without storage. */ }
  };
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeStage = narStages[activeIndex];
  if (!activeStage || project.media.length < narStages.length) return null;

  const selectStage = (nextIndex: number, focus = false) => {
    const normalized = (nextIndex + narStages.length) % narStages.length;
    if (normalized !== activeIndex) playSound('select');
    if (normalized === 0) setQuantity(1);
    setActiveIndex(normalized);
    if (focus) tabRefs.current[normalized]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectStage(index - 1, true);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectStage(index + 1, true);
    }
    if (event.key === 'Home') {
      event.preventDefault();
      selectStage(0, true);
    }
    if (event.key === 'End') {
      event.preventDefault();
      selectStage(narStages.length - 1, true);
    }
  };

  return (
    <>
      <div className="nar-world" data-saved={savedCake} data-step={activeIndex} data-quantity={quantity}>
        <div className="nar-world__stage">
          <div className="nar-world__screen">
            {project.media.map((media, index) => (
              <div key={media.src} id={`nar-route-panel-${index}`}
                aria-labelledby={`nar-route-tab-${index}`} aria-hidden={activeIndex !== index}
                role="tabpanel" inert={activeIndex !== index}>
                <MediaTrigger
                  className="nar-world__media"
                  media={media}
                  onOpen={trigger => {
                    openerRef.current = trigger;
                    setLightboxIndex(index);
                  }}
                />
              </div>
            ))}
          </div>
        </div>
          <div aria-label={t('Nar shopping route', 'Путь покупателя в Nar')} className="nar-world__route" role="tablist">
            {narStages.map((stage, index) => (
              <button
                aria-controls={`nar-route-panel-${index}`}
                aria-selected={activeIndex === index}
                className={activeIndex === index ? 'is-active' : ''}
                id={`nar-route-tab-${index}`}
                key={index}
                onClick={() => selectStage(index)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                ref={(element) => { tabRefs.current[index] = element; }}
                role="tab"
                tabIndex={activeIndex === index ? 0 : -1}
                type="button"
              >
                <span>{String(index + 1).padStart(2, '0')}</span>
                <strong>{stage.label}</strong>
              </button>
            ))}
          </div>
        <div className="nar-world__story" aria-live="polite">
          <AnimatePresence initial={false} mode="wait">
            <motion.div animate={{ opacity: 1, y: 0 }} exit={{ opacity: reduceMotion ? 1 : 0 }}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }} key={activeIndex}>
              {activeIndex !== 2 ? <p>{activeStage.detail}</p> : (
                <div className="nar-quantity" role="group" aria-label={activeStage.detail}>
                  <button type="button" aria-label={t('Remove one cake', 'Убрать один торт')} disabled={quantity === 1}
                    onClick={() => { playSound('select'); setQuantity(quantity - 1); }}>−</button>
                  <span>{quantity} × 1 {t('kg', 'кг')}</span>
                  <button type="button" aria-label={t('Add one cake', 'Добавить один торт')} disabled={quantity === 9}
                    onClick={() => { playSound('select'); setQuantity(quantity + 1); }}>+</button>
                  <output key={quantity} aria-label={t('Total price', 'Итого')}>{cakeAmounts[locale].format(2890 * quantity / 100)} AZN</output>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="nar-world__truth">
          <button type="button" className="nar-browse" onClick={() => selectStage(activeIndex + 1)}>
            <span key={activeIndex}>{activeStage.next}</span> <ArrowIcon />
          </button>
          <button aria-label={savedCake ? t('Chocolate cake saved', 'Шоколадный торт в избранном') : t('Save chocolate cake', 'Добавить шоколадный торт в избранное')} aria-pressed={savedCake} className="nar-save-choice" onClick={toggleCake} type="button">
            <HeartIcon filled={savedCake} /><span key={String(savedCake)}>{savedCake ? t('Saved', 'В избранном') : t('Save', 'В избранное')}</span>
          </button>
        </div>
      </div>

      <MediaLightbox
        activeIndex={lightboxIndex}
        media={project.media}
        onChange={setLightboxIndex}
        returnFocusRef={openerRef}
      />
    </>
  );
}

const inboundOutcomeLabels = {
  en: {
  memory: 'Stored decision received',
  held: 'Quiet-hours decision received',
  released: 'Released alert received',
  },
  ru: {
    memory: 'Цена записана',
    held: 'Уведомление отложено на время тихих часов',
    released: 'Получен сигнал об уведомлении',
  },
} as const;

function BlasterVisual({
  project,
  trackerHandoff,
  showDesktopMedia,
}: {
  project: ProjectWorld;
  trackerHandoff: TrackerHandoffState | null;
  showDesktopMedia: boolean;
}) {
  const { locale, t } = useLocale();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const inboundLabel = trackerHandoff && trackerHandoff.status !== 'idle'
    ? inboundOutcomeLabels[locale][trackerHandoff.outcome]
    : null;

  return (
    <>
      <div className="blaster-experience">
        <MiniBlaster inboundSignal={inboundLabel} />

        {showDesktopMedia && <div className="blaster-evidence">
          <div aria-label={t('Original desktop game screenshots', 'Снимки оригинальной игры для ПК')} role="group" className="blaster-evidence__grid">
            {project.media.map((media, index) => (
              <MediaTrigger
                className="blaster-evidence__shot"
                media={media}
                key={media.src}
                onOpen={(trigger) => {
                  openerRef.current = trigger;
                  setLightboxIndex(index);
                }}
              />
            ))}
          </div>
        </div>}
      </div>

      <MediaLightbox
        activeIndex={lightboxIndex}
        media={project.media}
        onChange={setLightboxIndex}
        returnFocusRef={openerRef}
      />
    </>
  );
}

const noopHandoffReset = () => undefined;
const noopHandoffResolved = (_result: TrackerSignalResult) => undefined;

interface ProjectVisualProps {
  showDesktopMedia?: boolean;
  onHandoffReset: (() => void) | null;
  onHandoffResolved: ((result: TrackerSignalResult) => void) | null;
  project: ProjectWorld;
  trackerHandoff: TrackerHandoffState | null;
}

export function ProjectVisual({
  onHandoffReset,
  onHandoffResolved,
  showDesktopMedia = true,
  project,
  trackerHandoff,
}: ProjectVisualProps) {
  if (project.theme === 'nar') return <NarVisual project={project} />;
  if (project.theme === 'trendyol' && project.observatory) {
    return (
      <PriceObservatory
        config={project.observatory}
        handoffStatus={trackerHandoff?.status ?? 'idle'}
        onHandoffReset={onHandoffReset ?? noopHandoffReset}
        onHandoffResolved={onHandoffResolved ?? noopHandoffResolved}
      />
    );
  }
  return <BlasterVisual project={project} trackerHandoff={trackerHandoff} showDesktopMedia={showDesktopMedia} />;
}
