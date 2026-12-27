import { useEffect, useRef } from 'react';
import { controlOverlayEvent } from '../utils/controlOverlay';
import { destinationTop, focusScene, jumpToScene, sceneNavigationEvent, type SceneDestination } from '../utils/sceneNavigation';
import { rememberPosition, restoreSelection, savedPlace } from '../utils/portfolioHistory';
import { selectedWork, workFromPath } from '../data/work';
import { isPortfolioHome, portfolioPath } from '../i18n/paths';
import './SceneNavigation.css';

const fadeDuration = 380;
const fadeEasing = 'cubic-bezier(.45,0,.55,1)';
const passageId = 'blaster-passage';
const passageHash = '#' + passageId;

/** Only the veil animates during a chapter jump; scrolling itself is instantaneous. */
export function SceneNavigation({ enabled = true }: { enabled?: boolean } = {}) {
  const veilRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const veil = veilRef.current;
    const site = document.querySelector<HTMLElement>('.site');
    if (!enabled || !veil || !site) return;
    const root = document.documentElement;
    let active = false;
    let disposed = false;
    let pending: SceneDestination | null = null;
    let previousInert = false;
    let watchdog = 0;
    let visitId = 0;
    let lastHash = location.hash;
    const search = new URLSearchParams(location.search);
    const fromArticle = search.get('project');
    if (fromArticle && selectedWork.some(work => work.slug === fromArticle)) {
      search.delete('project');
      const url = location.pathname + (search.size ? '?' + search : '') + location.hash;
      history.replaceState({ ...history.state, portfolioWork: fromArticle }, '', url);
    }
    const animations = new Set<Animation>();
    const timers = new Set<number>();
    const paintWaits = new Set<() => void>();

    const later = (callback: () => void, delay: number) => {
      const id = window.setTimeout(() => { timers.delete(id); callback(); }, delay);
      timers.add(id);
      return id;
    };
    const phase = (value?: string) => {
      if (value) root.dataset.sceneTransition = value;
      else delete root.dataset.sceneTransition;
      window.dispatchEvent(new Event(controlOverlayEvent));
    };
    const animateVeil = (from: number, to: number) => new Promise<void>((resolve) => {
      const token = visitId;
      const animation = veil.animate([{ opacity: from }, { opacity: to }], {
        duration: fadeDuration, easing: fadeEasing, fill: 'both',
      });
      animations.add(animation);
      let finished = false;
      const complete = () => {
        if (finished) return;
        finished = true;
        window.clearTimeout(timeout);
        timers.delete(timeout);
        // Persist the endpoint even if the animation completion event is delayed.
        // The jump must happen under an opaque veil.
        if (!disposed && active && token === visitId) veil.style.opacity = String(to);
        animations.delete(animation);
        animation.cancel();
        resolve();
      };
      void animation.finished.catch(() => undefined).then(complete);
      const timeout = later(complete, fadeDuration + 150);
    });
    const waitForPaint = (align: () => void) => new Promise<void>((resolve) => {
      let frame = 0;
      const complete = () => {
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timeout);
        timers.delete(timeout);
        paintWaits.delete(complete);
        resolve();
      };
      const timeout = later(complete, 180);
      paintWaits.add(complete);
      // Let React, scroll-linked styles, and the canvas paint the new position
      // before uncovering it. The timeout also handles background tabs.
      frame = window.requestAnimationFrame(() => {
        align();
        frame = window.requestAnimationFrame(complete);
      });
    });
    const release = () => {
      window.clearTimeout(watchdog);
      site.inert = previousInert;
      site.setAttribute('aria-busy', 'false');
      veil.hidden = true;
      animations.forEach((animation) => animation.cancel());
      animations.clear();
      phase();
      active = false;
    };
    const commitDestination = (destination: SceneDestination) => {
      if (destination.history !== 'none' && destination.hash
          && (location.hash !== destination.hash || Math.abs(destinationTop(destination) - scrollY) > 2)) {
        rememberPosition();
        history.pushState({
          portfolioWork: destination.work ?? history.state?.portfolioWork,
          portfolioStory: history.state?.portfolioStory,
        }, '', destination.hash);
      }
      lastHash = location.hash;
      window.dispatchEvent(new Event(restoreSelection));
      jumpToScene(destination);
    };
    const anchorOnly = (destination: SceneDestination) => {
      // The anchor puts the first frame within reach. Afterwards normal scroll
      // input is the only clock; the page and the rest of the UI stay live.
      commitDestination(destination);
      focusScene(destination);
    };

    const visit = async (initial: SceneDestination) => {
      if (disposed || root.dataset.siteLoading === 'true') return;
      if (active) { pending = initial; return; }
      if (initial.element.id === passageId) { anchorOnly(initial); return; }
      active = true;
      const token = ++visitId;
      let destination = initial;
      let committed = false;
      const commit = () => {
        if (committed) return;
        if (pending) { destination = pending; pending = null; }
        commitDestination(destination);
        committed = true;
      };
      previousInert = site.inert;
      const immediate = initial.immediate || typeof veil.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches
        || Math.abs(destinationTop(initial) - window.scrollY) < 2;
      try {
        site.inert = true;
        site.setAttribute('aria-busy', 'true');
        phase('covering');
        // Keep the page recoverable if a browser suspends an animation or frame.
        watchdog = later(() => { if (!disposed && active) { commit(); release(); focusScene(destination); } }, 1600);
        if (!immediate) {
          veil.style.opacity = '0';
          veil.hidden = false;
          await animateVeil(0, 1);
        }
        if (disposed || !active || token !== visitId) return;
        phase('jumping');
        commit();
        phase('settling');
        if (!immediate) {
          // Let the prepared scene draw its new pose before uncovering it.
          await waitForPaint(() => {
            const limit = Math.max(0, root.scrollHeight - innerHeight);
            if (Math.abs(window.scrollY - Math.max(0, Math.min(limit, destinationTop(destination)))) > 1) {
              jumpToScene(destination);
            }
          });
        }
        if (disposed || !active || token !== visitId) return;
        phase('revealing');
        if (!immediate) await animateVeil(1, 0);
      } finally {
        if (!disposed && active && token === visitId) {
          release();
          focusScene(destination);
          const next = pending;
          pending = null;
          if (next) void visit(next);
        }
      }
    };
    const onRequest = (event: Event) => {
      event.preventDefault();
      void visit((event as CustomEvent<SceneDestination>).detail);
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin) return;
      if (workFromPath(url.pathname)) {
        rememberPosition();
        return;
      }
      if (portfolioPath(url.pathname) !== portfolioPath(location.pathname) || !url.hash) return;
      if (url.search !== location.search) {
        // Older absolute home anchors omit the locale. They still refer to the
        // current scene; do not reload WebGL or replace the address's language.
        const current = new URLSearchParams(location.search);
        const requested = url.searchParams.get('lang');
        if (requested && requested !== document.documentElement.lang) return;
        current.delete('lang');
        url.searchParams.delete('lang');
        if (url.searchParams.toString() !== current.toString()) return;
      }
      let id: string;
      try { id = decodeURIComponent(url.hash.slice(1)); } catch { return; }
      const element = document.getElementById(id);
      if (!element) return;
      event.preventDefault();
      if (!active && id === 'blaster' && link.hasAttribute('data-riven-skip-passage')) {
        anchorOnly({ element, hash: url.hash });
        return;
      }
      const rivenJump = link.hasAttribute('data-riven-jump')
        || Boolean(link.closest('.riven-world') && id === 'contact');
      void visit({ element, hash: url.hash, ...(link.dataset.work ? { work: link.dataset.work } : {}), immediate: link.classList.contains('skip-link') || rivenJump });
    };
    // This adjacent, opt-in anchor is silent, even when generic navigation
    // sounds are enabled. Modified links still use the browser's native path.
    const onPassageClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey
          || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('a[data-riven-passage]');
      if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
      if (link.hash !== passageHash || root.dataset.siteLoading === 'true') return;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const id = reduced ? 'blaster' : passageId;
      const element = document.getElementById(id);
      if (!element) return;
      event.preventDefault();
      event.stopPropagation();
      const destination = { element, hash: '#' + id };
      if (!active) anchorOnly(destination);
      else void visit({ ...destination, immediate: true });
    };
    const onPopState = (event: PopStateEvent) => {
      // Travel between a bookmark (including the reduced-motion bypass) and
      // its history neighbours at once. No replay and no preference reset.
      const immediateRivenHistory = [lastHash, location.hash].some(hash => hash === passageHash || hash === '#blaster');
      lastHash = location.hash;
      if (!isPortfolioHome(location.pathname)) return;
      if (event.state?.portfolioPhoto || event.state?.portfolioDetails) return;
      // Dialog history is handled by the viewer. The chapter underneath may
      // have changed height while it was open (for example on rotation).
      if (document.querySelector('.project-build[open][data-state="open"], body.k-control-open .media-lightbox')) return;
      document.querySelector('#k-control-dialog[open]')?.dispatchEvent(new Event('cancel', { cancelable: true }));
      const place = savedPlace();
      if (place) {
        const destination = { ...place, history: 'none' as const };
        if (!active && immediateRivenHistory) anchorOnly(destination);
        else void visit(destination);
        return;
      }
      let id = 'top';
      try { id = decodeURIComponent(location.hash.slice(1)) || 'top'; } catch { /* Fall back to Start. */ }
      const element = document.getElementById(id);
      if (!element) return;
      const destination = { element, history: 'none' as const };
      if (!active && immediateRivenHistory) anchorOnly(destination);
      else void visit({ ...destination, immediate: ['blaster', 'contact'].includes(id) });
    };
    document.addEventListener('click', onPassageClick, true);
    document.addEventListener('click', onClick);
    window.addEventListener(sceneNavigationEvent, onRequest);
    window.addEventListener('popstate', onPopState);
    return () => {
      disposed = true;
      document.removeEventListener('click', onPassageClick, true);
      document.removeEventListener('click', onClick);
      window.removeEventListener(sceneNavigationEvent, onRequest);
      window.removeEventListener('popstate', onPopState);
      timers.forEach((id) => window.clearTimeout(id));
      paintWaits.forEach((complete) => complete());
      if (active) release();
    };
  }, [enabled]);

  return <div aria-hidden="true" className="scene-transition" hidden ref={veilRef} />;
}
