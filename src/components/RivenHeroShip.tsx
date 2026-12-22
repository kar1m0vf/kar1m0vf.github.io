import { useCallback, useEffect, useRef, useState } from 'react';
import { useMotionValue, useReducedMotion } from 'motion/react';
import { ThreadSculpture } from './thread/ThreadSculpture';

/** Dormant while the visitor is in the original portfolio. Static art remains
 * visible until the first real WebGL frame; it also covers context loss and
 * reduced-capability browsers. Distant ships release their context entirely. */
export function RivenHeroShip() {
  const root = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const progress = useMotionValue(0);
  const reduced = Boolean(useReducedMotion());
  const reflect = useCallback((next: typeof status) => {
    setStatus(next);
    const figure = root.current?.closest<HTMLElement>('[data-riven-ship]');
    if (figure) figure.dataset.rivenReady = String(next === 'ready');
  }, []);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const figure = node.closest<HTMLElement>('[data-riven-ship]');
    if (!('IntersectionObserver' in window)) { reflect('fallback'); return; }
    const observer = new IntersectionObserver(entries => {
      const visible = entries.at(-1)?.isIntersecting ?? false;
      if (!visible) reflect('loading');
      setNear(visible);
    }, { rootMargin: '240px 0px' });
    observer.observe(node);
    return () => { observer.disconnect(); if (figure) delete figure.dataset.rivenReady; };
  }, [reflect]);

  return (
    <>
      <img className="riven-ship-poster" alt="" width="512" height="512" loading="lazy" draggable={false}
        decoding="async" src="/riven-orbit/vanguard-poster.webp" aria-hidden="true" />
      <div ref={root} className="riven-hero-ship" data-riven-vanguard="" data-renderer={status} aria-hidden="true"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {near && <ThreadSculpture framing="riven" onRendererChange={reflect} progress={progress} reduced={reduced} />}
      </div>
    </>
  );
}
