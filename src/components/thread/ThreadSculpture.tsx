import { prepareScene } from './prepareScene';
import type { ThreadSceneController } from './createThreadScene';
import { useEffect, useRef, useState } from 'react';
import { motion, useTransform, type MotionValue } from 'motion/react';
import { Monogram } from '../LoaderIdentity';
import { LancerPoster } from './LancerPoster';
import { mobileGraphicsBudget, mobileShipWarmDelayMs } from './mobileGraphics';

interface ThreadSculptureProps {
  framing?: 'intro' | 'riven' | 'closing';
  onRendererChange?: ((status: 'loading' | 'ready' | 'fallback') => void) | undefined;
  onReady?: (() => void) | undefined;
  progress: MotionValue<number>;
  reduced: boolean;
}

/** The story mounts beneath the loader so WebGL can prepare before the reveal. */
export function ThreadSculpture({ framing = 'intro', onReady, onRendererChange, progress, reduced }: ThreadSculptureProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const onReadyRef = useRef(onReady);
  const sceneRef = useRef<ThreadSceneController | null>(null);
  const reducedRef = useRef(reduced);
  const rebuildReducedScene = framing === 'closing' ? false : reduced;
  const [resident, setResident] = useState(() => framing !== 'closing' || typeof window === 'undefined' ||
    !('IntersectionObserver' in window) || !mobileGraphicsBudget().matches || location.hash === '#contact');
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const scale = useTransform(progress, [0, 0.5, 1], [1, 1.4, 2.4]);

  useEffect(() => { onRendererChange?.(status); }, [status, onRendererChange]);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    reducedRef.current = reduced;
    if (framing === 'closing') sceneRef.current?.setReduced(reduced);
  }, [framing, reduced]);

  useEffect(() => {
    // Keep the intro's original loader handoff. On phones the distant
    // contact ship has its own matching poster, so it doesn't need to own a
    // second GPU backbuffer/environment for the full length of the portfolio.
    if (framing === 'riven' || !hostRef.current || !('IntersectionObserver' in window)) return;
    const host = hostRef.current;
    const budget = mobileGraphicsBudget();
    const prepareDuringBoot = framing === 'intro' || location.hash === '#contact';
    let near = prepareDuringBoot;
    let booted = document.querySelector('.site')?.getAttribute('aria-busy') === 'false';
    let active = prepareDuringBoot || !budget.matches;
    let lastTravel = -Infinity;
    let warmTimer: number | undefined;
    const sync = () => {
      const keep = !budget.matches || (prepareDuringBoot && !booted) || near;
      if (!keep && warmTimer !== undefined) { clearTimeout(warmTimer); warmTimer = undefined; }
      if (framing === 'closing' && budget.matches && keep && !active && !(prepareDuringBoot && !booted)) {
        const left = mobileShipWarmDelayMs - (performance.now() - lastTravel);
        if (left > 0) {
          if (warmTimer === undefined) warmTimer = window.setTimeout(() => { warmTimer = undefined; sync(); }, left + 1);
          return;
        }
      }
      active = keep;
      setResident(keep);
    };
    const travel = () => { if (near && !active && budget.matches) lastTravel = performance.now(); };
    const observer = new IntersectionObserver(entries => {
      const next = entries.at(-1)?.isIntersecting ?? near;
      if (!near && next) lastTravel = performance.now();
      near = next;
      sync();
    }, { rootMargin: framing === 'intro' ? '180% 0px' : '75% 0px' });
    observer.observe(host);
    if (framing === 'closing') window.addEventListener('scroll', travel, { passive: true });
    const ready = () => { booted = true; sync(); };
    window.addEventListener('portfolio:ready', ready);
    budget.addEventListener('change', sync);
    return () => {
      observer.disconnect(); clearTimeout(warmTimer);
      window.removeEventListener('scroll', travel);
      window.removeEventListener('portfolio:ready', ready);
      budget.removeEventListener('change', sync);
    };
  }, [framing]);

  useEffect(() => {
    if (!hostRef.current) return;
    if (!resident) {
      setStatus('fallback');
      // An offscreen contact poster is a complete, renderable boot state.
      if (framing === 'closing') onReadyRef.current?.();
      return;
    }
    const host = hostRef.current;
    let cancelled = false;
    let readyReported = false;
    let controller: ThreadSceneController | null = null;

    setStatus('loading');

    const reportReady = () => {
      if (cancelled || readyReported) return;
      readyReported = true;
      onReadyRef.current?.();
    };

    const useFallback = () => {
      if (cancelled) return;
      setStatus('fallback');
      reportReady();
    };

    void Promise.all([prepareScene(import('./createThreadScene')),
      framing === 'riven' ? import('./rivenVanguard').then(module => () => module.createRivenVanguard(false))
        : framing === 'closing' ? import('./rivenLancer').then(module => module.createRivenLancer) : undefined,
    ]).then(([{ createThreadScene }, shipFactory]) => {
      if (cancelled) return;
      const scene = createThreadScene(host, {
        framing,
        ...(shipFactory ? { shipFactory } : {}),
        getProgress: () => progress.get(),
        reduced: reducedRef.current,
        onReady: () => { if (!cancelled) { setStatus('ready'); reportReady(); } },
        onUnavailable: useFallback,
      });

      if (!scene) {
        useFallback();
        return;
      }

      controller = scene;
      sceneRef.current = scene;
    }).catch(useFallback);

    return () => {
      cancelled = true;
      if (sceneRef.current === controller) sceneRef.current = null;
      controller?.dispose();
    };
  }, [framing, progress, rebuildReducedScene, resident]);

  return (
    <div aria-hidden="true" className="thread-sculpture" data-renderer={status} data-framing={framing}
      data-model={framing === 'closing' ? 'lancer' : framing === 'riven' ? 'vanguard' : undefined}>
      {framing === 'intro' ? (
        <motion.svg className="thread-sculpture__fallback" style={reduced ? {} : { scale }} viewBox="0 0 370 390">
          <Monogram />
        </motion.svg>
      ) : framing === 'closing' ? (
        <LancerPoster animate={status !== 'ready' && !reduced} hidden={status === 'ready'} />
      ) : null}
      <div className="thread-sculpture__canvas" ref={hostRef}
        style={framing === 'intro' ? undefined : { transition: 'none' }} />
    </div>
  );
}
