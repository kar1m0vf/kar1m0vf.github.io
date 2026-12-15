import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';

export function MiddleThread({ children, onReady }: { children: ReactNode; onReady?: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('loading');
  const reduced = Boolean(useReducedMotion());
  const onReadyRef = useRef(onReady);
  useEffect(() => { onReadyRef.current = onReady; }, [onReady]);

  useEffect(() => {
    const element = root.current;
    const canvasHost = host.current;
    if (!element || !canvasHost) return;
    let cancelled = false;
    let dispose: (() => void) | null = null;
    setStatus('loading');
    const settled = (state: 'ready' | 'fallback') => {
      if (cancelled) return;
      setStatus(state);
      onReadyRef.current?.();
    };
    void Promise.all([
      import('./createMiddleScene'),
      import('./threadLight').then(light => light.prepareThreadLight()),
    ]).then(([{ createMiddleScene }]) => {
      if (cancelled) return;
      dispose = createMiddleScene(canvasHost, element, {
        reduced,
        onReady: () => settled('ready'),
        onUnavailable: () => settled('fallback'),
      });
      if (!dispose) settled('fallback');
    }).catch(() => settled('fallback'));
    return () => { cancelled = true; dispose?.(); };
  }, [reduced]);

  return (
    <div className="continuous-story" data-renderer={status} ref={root}>
      <div aria-hidden="true" className="continuity-layer">
        <div className="continuity-stage">
          <div className="lab-horizon" />
        </div>
        <div className="continuity-track">
          <div className="continuity-canvas" ref={host} />
        </div>
        <div className="continuity-wash" />
      </div>
      {children}
    </div>
  );
}
