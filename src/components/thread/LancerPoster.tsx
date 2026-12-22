import { useEffect, useId, useRef } from 'react';

/** Both layers use the exact same 560px artboard as the contact poster. */
export function LancerPoster({ animate, hidden }: { animate: boolean; hidden: boolean }) {
  const view = useRef<HTMLDivElement>(null);
  const id = useId().replace(/:/g, '');
  useEffect(() => {
    const node = view.current;
    if (!node || !animate) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      node.dataset.inView = String(entries.at(-1)?.isIntersecting ?? false);
    });
    observer.observe(node);
    return () => { observer.disconnect(); delete node.dataset.inView; };
  }, [animate]);
  return <div className="lancer-poster" ref={view} hidden={hidden} data-live={animate ? '' : undefined}>
    <div className="lancer-poster__square">
      {animate && <svg viewBox="0 0 560 560" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={id+'-sleeve'} x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#edb477" /><stop offset=".28" stopColor="#e39b69" stopOpacity=".88" />
            <stop offset=".7" stopColor="#c27148" stopOpacity=".55" /><stop offset="1" stopColor="#ab5b39" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={id+'-core'} x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#fff0bf" /><stop offset=".35" stopColor="#ffcc91" />
            <stop offset="1" stopColor="#e48449" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g transform="translate(158 382) rotate(42)">
          <path className="lancer-poster__mantle" fill={`url(#${id}-sleeve)`}
            d="M-12 -4 Q-11 19 -8 38 C-6 57 -8 70 -3 89 Q1 106 2 129 Q8 91 6 72 Q14 44 12 27 L12 -4Z" />
          <path className="lancer-poster__core" fill={`url(#${id}-core)`}
            d="M-7 -4 Q-7 11 -4 25 C-1 41 -3 51 1 71 Q2 51 4 40 Q9 23 6 -4Z" />
        </g>
      </svg>}
      <img alt="" decoding="async" loading="lazy" draggable={false} src="/riven-orbit/lancer-poster.webp" />
    </div>
  </div>;
}
