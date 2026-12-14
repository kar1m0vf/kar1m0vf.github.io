import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { beginEntryHandoff, finishEntryHandoff } from '../utils/entryHandoff';
import { savedPlace } from '../utils/portfolioHistory';
import { jumpToScene } from '../utils/sceneNavigation';
import { GalleryPreloads } from './ProjectVisuals';
import { loadMiniBlasterAssets } from './blaster/assets';
import { LoaderIdentity } from './LoaderIdentity';

const galleryPreloads = <GalleryPreloads />;
const maximumWaitTime = 12_000;
const sceneCount = 3;

interface SiteLoaderProps {
  scenesReady: number;
  onComplete: () => void;
}

function preparePortfolio(signal: AbortSignal) {
  // Let <picture> choose one resolution and format for this device. Mobile
  // previews and full views often resolve to the same file, so share its decode.
  const decoded = new Map<string, Promise<void>>();
  const images = document.querySelectorAll<HTMLImageElement>('.site img, .site-loader__preloads img');
  const tasks: Promise<unknown>[] = Array.from(images, async image => {
    image.loading = 'eager';
    if (!image.complete) {
      await new Promise<void>((resolve, reject) => {
        image.addEventListener('load', () => resolve(), { once: true, signal });
        image.addEventListener('error', reject, { once: true, signal });
      });
    }
    if (!image.naturalWidth) throw new Error('Portfolio image unavailable');
    const source = image.currentSrc || image.src;
    if (!decoded.has(source)) decoded.set(source, image.decode());
    return decoded.get(source);
  });
  tasks.push(loadMiniBlasterAssets());
  if ('fonts' in document) {
    tasks.push(
      document.fonts.load('400 1em "Instrument Serif"'),
      document.fonts.load('italic 400 1em "Instrument Serif"'),
      document.fonts.load('400 1em "Manrope Variable"', 'Kamil GələcəyiYazanlar'),
      document.fonts.ready,
    );
  }
  return tasks;
}

export function SiteLoader({ scenesReady, onComplete }: SiteLoaderProps) {
  const reduceMotion = useReducedMotion();
  const [returning] = useState(() => document.referrer.startsWith(location.origin + '/work/')
    || (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'back_forward');
  const minimumVisibleTime = reduceMotion || returning ? 0 : 1500;
  const exitSeconds = reduceMotion ? .12 : returning ? .46 : 1.16;
  const startedAtRef = useRef(performance.now());
  const completionReportedRef = useRef(false);
  const threadRef = useRef<SVGSVGElement>(null);
  const readoutRef = useRef<HTMLOutputElement>(null);
  const progressRef = useRef({ time: performance.now(), value: 0 });
  const [assets, setAssets] = useState({ ready: 0, total: 0 });
  const [isExiting, setIsExiting] = useState(false);
  const [usedFallback, setUsedFallback] = useState(false);
  const resourceProgress = assets.total ? (assets.ready + scenesReady) / (assets.total + sceneCount) : 0;

  useLayoutEffect(() => {
    document.documentElement.dataset.siteLoading = 'true';
    delete document.documentElement.dataset.booting;
    return () => {
      delete document.documentElement.dataset.siteLoading;
      finishEntryHandoff();
    };
  }, []);

  useLayoutEffect(() => {
    if (!isExiting) return;
    // Resolve a deep link while the loader is still opaque, not after revealing Hero.
    let id = 'top';
    try { id = decodeURIComponent(location.hash.slice(1)) || 'top'; } catch { /* Use Start. */ }
    const place = savedPlace();
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (place && (navigation?.type === 'back_forward' || history.state?.portfolioPhoto || history.state?.portfolioDetails)) {
      jumpToScene(place);
      return;
    }
    const destination = document.getElementById(id);
    if (destination) jumpToScene({ element: destination });
    if (id === 'top' && !returning && !reduceMotion && threadRef.current) {
      beginEntryHandoff(threadRef.current.getBoundingClientRect());
    }
  }, [isExiting, reduceMotion, returning]);

  useEffect(() => {
    if (!isExiting) return;
    const timer = window.setTimeout(() => {
      if (!completionReportedRef.current) { completionReportedRef.current = true; onComplete(); }
    }, exitSeconds * 1000 + 340);
    return () => window.clearTimeout(timer);
  }, [isExiting, onComplete, exitSeconds]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    // StrictMode replays effects during mounting. Start one batch after that
    // pass, when the complete page and the extra gallery pictures are in place.
    queueMicrotask(() => {
      if (signal.aborted) return;
      const tasks = preparePortfolio(signal);
      let ready = 0;
      setAssets({ ready, total: tasks.length });
      for (const task of tasks) {
        void task.catch(() => { if (!signal.aborted) setUsedFallback(true); }).then(() => {
          if (!signal.aborted) setAssets({ ready: ++ready, total: tasks.length });
        });
      }
    });
    return () => controller.abort();
  }, []);

  useLayoutEffect(() => {
    // Keep the numeric readout and the face of the monogram in lockstep.
    const thread = threadRef.current;
    const readout = readoutRef.current;
    if (!thread || !readout) return;
    let frame = 0;
    const updateProgress = (time: number) => {
      const elapsed = Math.max(0, time - startedAtRef.current);
      const cap = minimumVisibleTime ? elapsed / minimumVisibleTime : 1;
      const last = progressRef.current;
      const target = Math.min(resourceProgress, cap);
      const blend = 1 - Math.exp(-Math.max(0, time - last.time) / 75);
      const progress = isExiting ? 1 : Math.max(last.value, target - last.value < .001 || reduceMotion
        ? target : last.value + (target - last.value) * blend);
      progressRef.current = { time, value: progress };
      thread.style.setProperty('--loader-progress', String(progress));
      readout.value = `${String(Math.floor(progress * 100)).padStart(2, '0')}%`;
      if (progress < resourceProgress) frame = requestAnimationFrame(updateProgress);
    };
    updateProgress(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [isExiting, resourceProgress, minimumVisibleTime, reduceMotion]);

  useEffect(() => {
    if (resourceProgress < 1 || isExiting) return;
    const remaining = Math.max(0, minimumVisibleTime - (performance.now() - startedAtRef.current));
    const timer = window.setTimeout(() => setIsExiting(true), remaining);
    return () => window.clearTimeout(timer);
  }, [resourceProgress, isExiting, minimumVisibleTime]);

  useEffect(() => {
    if (isExiting) return;

    const fallbackTimer = window.setTimeout(() => {
      setUsedFallback(true);
      setIsExiting(true);
    }, maximumWaitTime);

    return () => window.clearTimeout(fallbackTimer);
  }, [isExiting]);

  const completeLoader = () => {
    if (!isExiting || completionReportedRef.current) return;
    completionReportedRef.current = true;
    onComplete();
  };

  return (
    <motion.div
      animate={isExiting ? { opacity: 0 } : { opacity: 1 }}
      aria-live="polite"
      className={`site-loader${isExiting ? ' site-loader--exit' : ''}`}
      initial={false}
      onAnimationComplete={completeLoader}
      role="status"
      transition={{
        delay: 0,
        duration: exitSeconds,
        ease: [0.35, 0, 0.2, 1],
      }}
    >
      {galleryPreloads}
      <span className="sr-only">
        {isExiting ? 'Portfolio ready.' : usedFallback ? 'Loading portfolio with available media.' : 'Loading portfolio.'}
      </span>
      <LoaderIdentity isExiting={isExiting} readoutRef={readoutRef} threadRef={threadRef} />
    </motion.div>
  );
}
