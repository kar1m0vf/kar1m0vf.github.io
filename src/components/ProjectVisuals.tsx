import { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { KeyboardEvent } from 'react';
import type {
  ProjectMedia,
  ProjectWorld,
  TrackerHandoffState,
  TrackerSignalResult,
} from '../types';
import { useSound } from '../audio/SoundProvider';
import { projectWorlds } from '../data/projects';
import { ArrowIcon, HeartIcon } from './Icons';
import { PriceObservatory } from './PriceObservatory';
import { ResponsiveImage } from './ResponsiveImage';
import { MediaLightbox } from './MediaLightbox';
import MiniBlaster from './blaster/MiniBlaster';

const narPreviewSizes = '(min-width: 960px) 38vw, 90vw';

// The demo panels already contain every preview. Prime the full-screen sizes, too.
export function GalleryPreloads() {
  return (
    <div className="site-loader__preloads" hidden>
      {projectWorlds.flatMap(project => {
        if (project.theme !== 'nar' && project.theme !== 'blaster') return [];
        return project.media.map(media => <ResponsiveImage key={media.src} media={media} sizes="100vw" />);
      })}
    </div>
  );
}

interface MediaTriggerProps {
  className?: string;
  eager?: boolean;
  media: ProjectMedia;
  onOpen: (trigger: HTMLButtonElement) => void;
  sizes: string;
}

function MediaTrigger({ className = '', eager = false, media, onOpen, sizes }: MediaTriggerProps) {
  return (
    <button
      aria-label={`Open full view: ${media.alt}`}
      className={`media-shot ${className}`}
      onClick={(event) => onOpen(event.currentTarget)}
      type="button"
    >
      <ResponsiveImage eager={eager} media={media} sizes={sizes} />
      <span className="media-shot__caption">{media.caption}</span>
      <span aria-hidden="true" className="media-shot__open">
        Full view <ArrowIcon />
      </span>
    </button>
  );
}

const narStages = [
  { label: 'Shop', detail: 'Looking for a birthday cake? Start with the full menu.', next: 'Browse menu' },
  { label: 'Menu', detail: '20 items on the menu. Pick the chocolate cake to see its price.', next: 'Chocolate cake' },
  { label: 'Cake', detail: 'Chocolate cake · 1 kg', next: 'Start over' },
] as const;

function NarVisual({ project }: { project: ProjectWorld }) {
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
      <div className="nar-world" data-saved={savedCake} data-step={activeIndex}>
        <div className="nar-world__stage">
          <div className="nar-world__screen">
            {project.media.map((media, index) => (
              <div key={media.src} id={`nar-route-panel-${index}`}
                aria-labelledby={`nar-route-tab-${index}`} aria-hidden={activeIndex !== index}
                role="tabpanel" inert={activeIndex !== index}>
                <MediaTrigger
                  className="nar-world__media"
                  eager
                  media={media}
                  onOpen={trigger => {
                    openerRef.current = trigger;
                    setLightboxIndex(index);
                  }}
                  sizes={narPreviewSizes}
                />
              </div>
            ))}
          </div>
        </div>
          <div aria-label="Nar shopping route" className="nar-world__route" role="tablist">
            {narStages.map((stage, index) => (
              <button
                aria-controls={`nar-route-panel-${index}`}
                aria-selected={activeIndex === index}
                className={activeIndex === index ? 'is-active' : ''}
                id={`nar-route-tab-${index}`}
                key={stage.label}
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
              initial={reduceMotion ? false : { opacity: 0, y: 8 }} key={activeStage.label}>
              {activeIndex !== 2 ? <p>{activeStage.detail}</p> : (
                <div className="nar-quantity" role="group" aria-label={activeStage.detail}>
                  <button type="button" aria-label="Remove one cake" disabled={quantity === 1}
                    onClick={() => { playSound('select'); setQuantity(quantity - 1); }}>−</button>
                  <span>{quantity} × 1 kg</span>
                  <button type="button" aria-label="Add one cake" disabled={quantity === 9}
                    onClick={() => { playSound('select'); setQuantity(quantity + 1); }}>+</button>
                  <output key={quantity} aria-label="Total price">{(2890 * quantity / 100).toFixed(2)} AZN</output>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="nar-world__truth">
          <button type="button" className="nar-browse" onClick={() => selectStage(activeIndex + 1)}>
            <span key={activeIndex}>{activeStage.next}</span> <ArrowIcon />
          </button>
          <button aria-label={savedCake ? 'Chocolate cake saved' : 'Save chocolate cake'} aria-pressed={savedCake} className="nar-save-choice" onClick={toggleCake} type="button">
            <HeartIcon filled={savedCake} /><span key={String(savedCake)}>{savedCake ? 'Saved' : 'Save'}</span>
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
  memory: 'Stored decision received',
  held: 'Quiet-hours decision received',
  released: 'Released alert received',
} as const;

function BlasterVisual({
  project,
  trackerHandoff,
}: {
  project: ProjectWorld;
  trackerHandoff: TrackerHandoffState | null;
}) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const inboundLabel = trackerHandoff && trackerHandoff.status !== 'idle'
    ? inboundOutcomeLabels[trackerHandoff.outcome]
    : null;

  return (
    <>
      <div className="blaster-experience">
        <MiniBlaster inboundSignal={inboundLabel} />

        <div className="blaster-evidence">
          <div aria-label="Original desktop game screenshots" role="group" className="blaster-evidence__grid">
            {project.media.map((media, index) => (
              <MediaTrigger
                className="blaster-evidence__shot"
                media={media}
                key={media.src}
                onOpen={(trigger) => {
                  openerRef.current = trigger;
                  setLightboxIndex(index);
                }}
                sizes="96px"
              />
            ))}
          </div>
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

const noopHandoffReset = () => undefined;
const noopHandoffResolved = (_result: TrackerSignalResult) => undefined;

interface ProjectVisualProps {
  onHandoffReset: (() => void) | null;
  onHandoffResolved: ((result: TrackerSignalResult) => void) | null;
  project: ProjectWorld;
  trackerHandoff: TrackerHandoffState | null;
}

export function ProjectVisual({
  onHandoffReset,
  onHandoffResolved,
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
  return <BlasterVisual project={project} trackerHandoff={trackerHandoff} />;
}
