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

const narPreviewSizes = '(min-width: 960px) 36vw, 86vw';

// The page already contains the first Nar tab and all the Blaster thumbnails.
// Only prime the other tabs and the larger full-screen views behind the intro.
export function GalleryPreloads() {
  return (
    <div className="site-loader__preloads" hidden>
      {projectWorlds.flatMap(project => {
        if (project.theme !== 'nar' && project.theme !== 'blaster') return [];
        return project.media.map((media, index) => (
          <div key={media.src}>
            {project.theme === 'nar' && index > 0 && <ResponsiveImage media={media} sizes={narPreviewSizes} />}
            <ResponsiveImage media={media} sizes="100vw" />
          </div>
        ));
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
  {
    label: 'Discover',
    headline: 'Start with the cake.',
    detail: 'The first photograph leads straight to the menu.',
  },
  {
    label: 'Narrow',
    headline: 'Search by taste.',
    detail: 'Type an ingredient, filter by category and compare prices within the results.',
  },
  {
    label: 'Choose',
    headline: 'Keep your shortlist.',
    detail: 'Check the ingredients and portion size, then save the cake or add it to your basket.',
  },
] as const;

function NarVisual({ project }: { project: ProjectWorld }) {
  const { playSound } = useSound();
  const [activeIndex, setActiveIndex] = useState(0);
  const [savedCake, setSavedCake] = useState(() => {
    try { return localStorage.getItem('portfolio:nar-favourite:v1') === 'chocolate'; } catch { return false; }
  });
  const toggleCake = () => {
    const next = !savedCake;
    setSavedCake(next);
    try { if (next) localStorage.setItem('portfolio:nar-favourite:v1', 'chocolate'); else localStorage.removeItem('portfolio:nar-favourite:v1'); } catch { /* The demo also works without storage. */ }
  };
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeMedia = project.media[activeIndex];
  const activeStage = narStages[activeIndex];
  if (!activeMedia || !activeStage || project.media.length < narStages.length) return null;

  const selectStage = (nextIndex: number, focus = false) => {
    const normalized = (nextIndex + narStages.length) % narStages.length;
    if (normalized !== activeIndex) playSound('select');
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
            <AnimatePresence initial={false} mode="wait">
              <motion.div
                animate={{ opacity: 1, y: 0, scale: 1 }}
                aria-labelledby={`nar-route-tab-${activeIndex}`}
                exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -12, scale: 0.97 }}
                id="nar-route-panel"
                initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
                key={activeMedia.src}
                role="tabpanel"
                transition={{ duration: reduceMotion ? 0 : 0.52, ease: [0.22, 1, 0.36, 1] }}
              >
                <MediaTrigger
                  className="nar-world__media"
                  eager={activeIndex > 0}
                  media={activeMedia}
                  onOpen={(trigger) => {
                    openerRef.current = trigger;
                    setLightboxIndex(activeIndex);
                  }}
                  sizes={narPreviewSizes}
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
          <div aria-label="Nar shopping route" className="nar-world__route" role="tablist">
            {narStages.map((stage, index) => (
              <button
                aria-controls="nar-route-panel"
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
              <strong>{activeStage.headline}</strong>
              <p>{activeStage.detail}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="nar-world__truth">
          <div><strong>Found a favourite?</strong><p>This small demo remembers your choice when you refresh.</p></div>
          <button aria-pressed={savedCake} className="nar-save-choice" onClick={toggleCake} type="button"><HeartIcon filled={savedCake} />{savedCake ? 'Chocolate cake saved' : 'Save chocolate cake'}</button>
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
          <header className="blaster-evidence__heading">
            <div>
              <span>The original Blaster</span>
              <strong>There’s a bigger game behind this one.</strong>
            </div>
            <p>Explore the original desktop game: waves, bosses, and a Windows release.</p>
          </header>
          <div className="blaster-evidence__grid">
            {project.media.map((media, index) => (
              <MediaTrigger
                className="blaster-evidence__shot"
                media={media}
                key={media.src}
                onOpen={(trigger) => {
                  openerRef.current = trigger;
                  setLightboxIndex(index);
                }}
                sizes="(min-width: 901px) 30vw, 84vw"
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
