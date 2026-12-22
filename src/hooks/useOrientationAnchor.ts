import { useEffect } from 'react';
import { destinationTop, jumpToScene } from '../utils/sceneNavigation';

const sectionIds = ['top', 'work', 'journey', 'connections', 'raceflow', 'abb', 'shadowops', 'nar', 'trendyol', 'blaster-passage', 'blaster', 'contact'] as const;
interface OrientationAnchor { element: HTMLElement; progress: number }
interface OrientationSection { element: HTMLElement; stage: HTMLElement | null }

function layoutFor({ element, stage }: OrientationSection, y: number) {
  const rect = element.getBoundingClientRect();
  // The pinned passage uses a stable svh, not the dynamic viewport height.
  const frameHeight = stage?.getBoundingClientRect().height ?? window.innerHeight;
  return { element, top: rect.top + y, travel: Math.max(1, rect.height - frameHeight) };
}

/** Preserve the current chapter when rotation replaces the viewport's layout. */
export function useOrientationAnchor(disabled = false) {
  useEffect(() => {
    if (disabled) return;
    const elements = sectionIds.map(id => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    const sections = elements.map(element => ({
      element,
      stage: element.id === 'blaster-passage'
        ? element.querySelector<HTMLElement>('.riven-passage__stage')
        : null,
    }));
    let landscape = window.innerWidth > window.innerHeight;
    let anchor: OrientationAnchor | null = null;
    let retainedAnchor: OrientationAnchor | null = null;
    let cacheFrame = 0;
    let restoreFrame = 0;
    let restoreTimer = 0;
    let settleTimer = 0;
    let bounds: { element: HTMLElement; top: number; travel: number }[] | null = null;

    const cacheAnchor = () => {
      cacheFrame = 0;
      // Rotation can dispatch scroll before resize. Keep the previous layout's
      // anchor until the new layout has settled and its position is restored.
      if (retainedAnchor || (window.innerWidth > window.innerHeight) !== landscape) return;
      // Section starts are document coordinates. Scroll changes the marker,
      // while responsive layout changes invalidate the cached coordinates.
      const y = window.scrollY;
      bounds ??= sections.map(section => layoutFor(section, y)).sort((a, b) => a.top - b.top);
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

    const restore = () => {
      cancelAnimationFrame(restoreFrame);
      window.clearTimeout(restoreTimer);
      restoreFrame = restoreTimer = 0;
      const destination = retainedAnchor;
      if (destination?.element.isConnected) {
        const section = sections.find(({ element }) => element === destination.element);
        if (section?.stage) {
          const { top, travel } = layoutFor(section, window.scrollY);
          const visit = { element: destination.element, top: top + travel * destination.progress };
          if (Math.abs(visit.top - window.scrollY) > 1.5) jumpToScene(visit);
        } else {
          const visit = { element: destination.element, progress: destination.progress };
          const top = Math.min(destinationTop(visit), document.documentElement.scrollHeight - window.innerHeight);
          if (Math.abs(top - window.scrollY) > 1.5) jumpToScene(visit);
        }
      }
    };

    const finishRestore = () => {
      settleTimer = 0;
      if (!retainedAnchor) return;
      restore();
      retainedAnchor = null;
      queueCache();
    };

    const cancelRestoreOnInput = () => {
      if (!retainedAnchor) return;
      retainedAnchor = null;
      window.clearTimeout(settleTimer);
      settleTimer = 0;
      queueCache();
    };

    const queueRestore = () => {
      if (restoreFrame || restoreTimer) return;
      // iOS WebKit can suspend animation frames while it settles a rotation.
      // Keep the prior anchor and let either scheduler restore it once.
      restoreFrame = requestAnimationFrame(restore);
      restoreTimer = window.setTimeout(restore, 90);
    };

    const resize = () => {
      bounds = null;
      const nextLandscape = window.innerWidth > window.innerHeight;
      if (nextLandscape !== landscape) {
        retainedAnchor ??= anchor;
        window.clearTimeout(settleTimer);
        // Some mobile WebKit resizes expose the new viewport before responsive
        // sections finish reflowing. Keep the anchor until geometry stabilizes.
        settleTimer = window.setTimeout(finishRestore, 750);
      }
      landscape = nextLandscape;
      if (retainedAnchor) {
        cancelAnimationFrame(cacheFrame);
        cacheFrame = 0;
        queueRestore();
      } else queueCache();
    };

    const observer = new ResizeObserver(() => {
      bounds = null;
      if (retainedAnchor) queueRestore();
      else queueCache();
    });
    elements.forEach(element => observer.observe(element));
    cacheAnchor();
    window.addEventListener('scroll', queueCache, { passive: true });
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('orientationchange', resize, { passive: true });
    // Back/Forward can restore a different frame before the rotation settles.
    const scrollInputs = ['touchstart', 'pointerdown', 'wheel', 'keydown', 'popstate'] as const;
    for (const event of scrollInputs) window.addEventListener(event, cancelRestoreOnInput, { passive: true });
    return () => {
      window.removeEventListener('scroll', queueCache);
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
      for (const event of scrollInputs) window.removeEventListener(event, cancelRestoreOnInput);
      observer.disconnect();
      cancelAnimationFrame(cacheFrame);
      cancelAnimationFrame(restoreFrame);
      window.clearTimeout(restoreTimer);
      window.clearTimeout(settleTimer);
    };
  }, [disabled]);
}
