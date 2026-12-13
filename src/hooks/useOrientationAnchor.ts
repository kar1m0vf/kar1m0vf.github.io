import { useEffect } from 'react';
import { jumpToScene } from '../utils/sceneNavigation';

const sectionIds = ['top', 'work', 'journey', 'connections', 'raceflow', 'abb', 'shadowops', 'nar', 'trendyol', 'blaster', 'contact'] as const;
interface OrientationAnchor { element: HTMLElement; progress: number }

/** Preserve the current chapter when rotation replaces the viewport's layout. */
export function useOrientationAnchor(disabled = false) {
  useEffect(() => {
    if (disabled) return;
    const elements = sectionIds.map(id => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    let landscape = window.innerWidth > window.innerHeight;
    let anchor: OrientationAnchor | null = null;
    let retainedAnchor: OrientationAnchor | null = null;
    let cacheFrame = 0;
    let restoreFrame = 0;
    let bounds: { element: HTMLElement; top: number; travel: number }[] | null = null;

    const cacheAnchor = () => {
      cacheFrame = 0;
      // Rotation can dispatch scroll before resize. Keep the previous layout's
      // anchor until the new layout has settled and its position is restored.
      if (retainedAnchor || (window.innerWidth > window.innerHeight) !== landscape) return;
      // Section starts are document coordinates. Scroll changes the marker,
      // while responsive layout changes invalidate the cached coordinates.
      const y = window.scrollY;
      bounds ??= elements.map(element => {
        const rect = element.getBoundingClientRect();
        return { element, top: rect.top + y, travel: Math.max(1, rect.height - window.innerHeight) };
      }).sort((a, b) => a.top - b.top);
      let current = bounds[0];
      for (const section of bounds) {
        if (section.top > y + 1) break;
        current = section;
      }
      if (!current) return;
      anchor = { element: current.element, progress: Math.max(0, Math.min(1, (y - current.top) / current.travel)) };
    };

    const queueCache = () => {
      if (!cacheFrame && !retainedAnchor) cacheFrame = requestAnimationFrame(cacheAnchor);
    };

    const queueRestore = () => {
      cancelAnimationFrame(restoreFrame);
      restoreFrame = requestAnimationFrame(() => {
        restoreFrame = requestAnimationFrame(() => {
          restoreFrame = 0;
          const destination = retainedAnchor;
          if (destination?.element.isConnected) {
            jumpToScene({ element: destination.element, progress: destination.progress, history: 'none' });
          }
          retainedAnchor = null;
          queueCache();
        });
      });
    };

    const resize = () => {
      bounds = null;
      const nextLandscape = window.innerWidth > window.innerHeight;
      if (nextLandscape !== landscape && !retainedAnchor) retainedAnchor = anchor;
      landscape = nextLandscape;
      if (retainedAnchor) {
        cancelAnimationFrame(cacheFrame);
        cacheFrame = 0;
        queueRestore();
      } else queueCache();
    };

    const observer = new ResizeObserver(() => { bounds = null; queueCache(); });
    elements.forEach(element => observer.observe(element));
    cacheAnchor();
    window.addEventListener('scroll', queueCache, { passive: true });
    window.addEventListener('resize', resize, { passive: true });
    return () => {
      window.removeEventListener('scroll', queueCache);
      window.removeEventListener('resize', resize);
      observer.disconnect();
      cancelAnimationFrame(cacheFrame);
      cancelAnimationFrame(restoreFrame);
    };
  }, [disabled]);
}
