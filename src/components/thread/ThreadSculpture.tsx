import { useEffect, useId, useRef, useState } from 'react';
import { motion, useTransform, type MotionValue } from 'motion/react';
import { Monogram } from '../LoaderIdentity';

interface ThreadSculptureProps {
  framing?: 'intro' | 'closing';
  onReady?: (() => void) | undefined;
  progress: MotionValue<number>;
  reduced: boolean;
}

/** The story mounts beneath the loader so WebGL can prepare before the reveal. */
export function ThreadSculpture({ framing = 'intro', onReady, progress, reduced }: ThreadSculptureProps) {
  const artworkId = useId();
  const hostRef = useRef<HTMLDivElement>(null);
  const onReadyRef = useRef(onReady);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const glide = useTransform(progress, [0, 1], [1, .58]);
  const scale = useTransform(progress, [0, 0.5, 1], [1, 1.4, 2.4]);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    if (!hostRef.current) return;
    const host = hostRef.current;
    let cancelled = false;
    let readyReported = false;
    let dispose: (() => void) | undefined;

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

    void Promise.all([
      import('./createThreadScene'),
      import('./threadLight').then(light => light.prepareThreadLight()),
    ]).then(([{ createThreadScene }]) => {
      if (cancelled) return;
      const scene = createThreadScene(host, {
        framing,
        getProgress: () => reduced ? 0 : progress.get(),
        reduced,
        onReady: () => { if (!cancelled) { setStatus('ready'); reportReady(); } },
        onUnavailable: useFallback,
      });

      if (!scene) {
        useFallback();
        return;
      }

      dispose = scene;
    }).catch(useFallback);

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [framing, progress, reduced]);

  return (
    <div aria-hidden="true" className="thread-sculpture" data-renderer={status}>
      {framing === 'intro' ? (
        <motion.svg className="thread-sculpture__fallback" style={reduced ? {} : { scale }} viewBox="0 0 370 390">
          <Monogram />
        </motion.svg>
      ) : (
        <motion.svg className="thread-sculpture__fallback" style={reduced ? {} : { scale: glide }} viewBox="0 0 560 380">
          <defs>
            <linearGradient id={artworkId + '-inlay'} x1="0" x2="1" y1="0" y2=".45">
              <stop stopColor="#181818" /><stop offset=".23" stopColor="#c0c0c0" />
              <stop offset=".52" stopColor="#333" /><stop offset="1" stopColor="#eee" />
            </linearGradient>
          </defs>
          <g strokeLinejoin="round" stroke="#ccc" fill={`url(#${artworkId}-inlay)`} strokeWidth="1.6">
            <path d="M32 110 512 42 174 197Z" />
            <path d="M174 197 166 294 512 42Z" fill="#121212" />
            <path d="M195 224 166 294 512 42Z" />
            <path d="M195 224 236 337 512 42Z" fill="#242424" />
            <path d="M227 311 236 337 512 42Z" />
          </g>
        </motion.svg>
      )}
      <div className="thread-sculpture__canvas" ref={hostRef} />
    </div>
  );
}
