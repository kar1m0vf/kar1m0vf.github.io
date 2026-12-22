import { prepareScene } from './prepareScene';
import type { ThreadSceneController } from './createThreadScene';
import { useEffect, useRef, useState } from 'react';
import { motion, useTransform, type MotionValue } from 'motion/react';
import { Monogram } from '../LoaderIdentity';
import { LancerPoster } from './LancerPoster';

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
    if (!hostRef.current) return;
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
  }, [framing, progress, rebuildReducedScene]);

  return (
    <div aria-hidden="true" className="thread-sculpture" data-renderer={status} data-framing={framing}
      data-model={framing === 'closing' ? 'lancer' : framing === 'riven' ? 'vanguard' : undefined}>
      {framing === 'intro' ? (
        <motion.svg className="thread-sculpture__fallback" style={reduced ? {} : { scale }} viewBox="0 0 370 390">
          <Monogram />
        </motion.svg>
      ) : framing === 'closing' ? (
        <LancerPoster animate={status === 'fallback' && !reduced} hidden={status === 'ready'} />
      ) : null}
      <div className="thread-sculpture__canvas" ref={hostRef}
        style={framing === 'intro' ? undefined : { transition: 'none' }} />
    </div>
  );
}
