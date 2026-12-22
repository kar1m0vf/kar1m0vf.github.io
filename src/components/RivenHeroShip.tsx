import { useCallback, useEffect, useRef, useState } from 'react';
import { useMotionValue, useReducedMotion } from 'motion/react';
import { ThreadSculpture } from './thread/ThreadSculpture';
import { mobileGraphicsBudget, mobileShipWarmDelayMs } from './thread/mobileGraphics';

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
    const budget = mobileGraphicsBudget();
    const flight = node.closest<HTMLElement>('.flight');
    const passage = document.getElementById('blaster-passage');
    const intro = document.querySelector<HTMLElement>('[data-framing="intro"] .thread-sculpture__canvas');
    const gateCanvases = passage?.querySelectorAll('canvas');
    let visible = false;
    let idleTimer: number | undefined;
    let lastMotion = -Infinity;
    let frame = 0;
    let booted = document.querySelector('.site')?.getAttribute('aria-busy') === 'false';
    let active = false;
    const sync = () => {
      frame = 0;
      // The scroll path is already animated by the browser using an optically
      // matched render of the real ship. Never construct a GPU context halfway
      // through a touch swipe; mount the live geometry on the first quiet beat.
      const settled = flight?.hasAttribute('data-approach-settled');
      // Settled is an *entry* condition, not an eviction boundary. Scrubbing
      // a few pixels back and forth must not compile/dispose the same shaders
      // repeatedly. While reversing, keep the finished frame but park its GPU
      // loop. A live gate, intro or distant ship still releases it immediately.
      const allowed = visible && (!budget.matches || (booted && (settled || active) &&
        !intro?.querySelector('canvas') && (!gateCanvases || Array.from(gateCanvases).every(c => !c.width && !c.height))));
      if (!allowed && idleTimer !== undefined) { clearTimeout(idleTimer); idleTimer = undefined; }
      if (Boolean(allowed) === active) return;
      if (allowed && budget.matches) {
        const left = mobileShipWarmDelayMs - (performance.now() - lastMotion);
        if (left > 0) {
          if (idleTimer === undefined) idleTimer = window.setTimeout(() => { idleTimer = undefined; queue(); }, left + 1);
          return;
        }
      }
      active = Boolean(allowed);
      if (!active) reflect('loading');
      setNear(active);
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(sync); };
    const scroll = () => { if (visible && !active && budget.matches) lastMotion = performance.now(); };
    const observer = new IntersectionObserver(entries => {
      const next = entries.at(-1)?.isIntersecting ?? false;
      if (!visible && next && !active && budget.matches) lastMotion = performance.now();
      visible = next;
      queue();
    }, { rootMargin: '240px 0px' });
    observer.observe(node);
    // Observe gates that actually affect residency, not a 5-decimal progress
    // attribute rewritten on every scroll frame across the entire passage.
    const changes = new MutationObserver(queue);
    if (flight) changes.observe(flight, { attributes: true, attributeFilter: ['data-approach-settled'] });
    gateCanvases?.forEach(canvas => changes.observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] }));
    if (intro) changes.observe(intro, { childList: true });
    window.addEventListener('scroll', scroll, { passive: true });
    const ready = () => { booted = true; queue(); };
    window.addEventListener('portfolio:ready', ready);
    budget.addEventListener('change', queue);
    return () => {
      cancelAnimationFrame(frame); clearTimeout(idleTimer); observer.disconnect(); changes.disconnect();
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('portfolio:ready', ready);
      budget.removeEventListener('change', queue);
      if (figure) delete figure.dataset.rivenReady;
    };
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
