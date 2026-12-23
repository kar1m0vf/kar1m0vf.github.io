import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { beginEntryHandoff, finishEntryHandoff } from '../utils/entryHandoff';
import { savedPlace } from '../utils/portfolioHistory';
import { jumpToScene } from '../utils/sceneNavigation';
import { loadMiniBlasterAssets } from './blaster/assets';
import { LoaderIdentity } from './LoaderIdentity';
import { getLocale, useLocale } from '../i18n';
import { prepareRussianFonts } from '../i18n/fonts';

const maximumWaitTime = 45_000;
const sceneCount = 3;

interface SiteLoaderProps {
  scenesReady: number;
  onComplete: () => void;
  onUnavailable: () => void;
}

function preparePortfolio(signal: AbortSignal) {
  // All gallery photos are mounted at their final resolution in the demos.
  // Covers and full views share the same URL and one decode per source.
  const decoded = new Map<string, Promise<void>>();
  const images = document.querySelectorAll<HTMLImageElement>('.site img');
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
      // The current theme uses Manrope (including Azerbaijani glyphs).
      // Wait for every face used in layout, not unused legacy @font-face rules.
      document.fonts.load('400 1em "Manrope Variable"', 'Kamil GələcəyiYazanlar'),
      document.fonts.ready,
    );
  }
  if (getLocale() === 'ru') tasks.push(prepareRussianFonts());
  return tasks;
}

export function SiteLoader({ scenesReady, onComplete, onUnavailable }: SiteLoaderProps) {
  const { t } = useLocale();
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
    // pass, when the complete page and all gallery pictures are in place.
    queueMicrotask(() => {
      if (signal.aborted) return;
      const tasks = preparePortfolio(signal);
      let ready = 0;
      setAssets({ ready, total: tasks.length });
      for (const task of tasks) {
        void task.then(() => {
          if (!signal.aborted) setAssets({ ready: ++ready, total: tasks.length });
        }, () => {
          if (!signal.aborted) onUnavailable();
        });
      }
    });
    return () => controller.abort();
  }, [onUnavailable]);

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

    // A timeout is not proof of readiness. Keep slow requests behind the
    // monogram; if stalled, unmount the scene and show the readable profile.
    // Background tabs suspend WebGL and rAF. Don't time out a hidden tab.
    let timer: number | undefined;
    let remaining = maximumWaitTime;
    let start = performance.now();
    const update = () => {
      if (timer !== undefined) {
        window.clearTimeout(timer);
        remaining -= performance.now() - start;
        timer = undefined;
      }
      if (document.hidden) return;
      start = performance.now();
      timer = window.setTimeout(onUnavailable, remaining);
    };
    update();
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [isExiting, onUnavailable]);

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
      <span className="sr-only">
        {isExiting ? t('Portfolio ready.', 'Портфолио готово.') : t('Loading portfolio.', 'Загрузка портфолио.')}
      </span>
      <LoaderIdentity isExiting={isExiting} readoutRef={readoutRef} threadRef={threadRef} />
    </motion.div>
  );
}
