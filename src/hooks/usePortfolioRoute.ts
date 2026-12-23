import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { workFromPath, workPath, type Work } from '../data/work';
import { getLocale, localizedHref, useLocale } from '../i18n';
import { updatePageMetadata } from '../i18n/pageMetadata';
import { controlOverlayEvent } from '../utils/controlOverlay';
import { rememberPosition, restoreSelection, savedPlace } from '../utils/portfolioHistory';
import { focusScene, focusWithoutScrolling, jumpToScene } from '../utils/sceneNavigation';

function homeDestination() {
  let id = 'top';
  try { id = decodeURIComponent(location.hash.slice(1)) || 'top'; } catch { /* Use the first section. */ }
  return document.getElementById(id) ?? document.getElementById('top');
}

export function usePortfolioRoute() {
  const { locale } = useLocale();
  const [project, setProject] = useState(() => workFromPath(location.pathname));
  const [hasHome, setHasHome] = useState(!project);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousPath = useRef(location.pathname);
  const pending = useRef<'link' | 'history' | null>(null);
  const homeOpener = useRef<HTMLElement | null>(null);

  const show = useCallback((next: Work | undefined, kind: 'link' | 'history') => {
    pending.current = kind;
    if (!next) setHasHome(true);
    setProject(next);
  }, []);

  const openCaseStudy = useCallback((next: Work, opener: HTMLElement | null) => {
    if (workFromPath(location.pathname)) {
      history.replaceState({ ...history.state, portfolioArticleY: window.scrollY }, '');
    } else {
      rememberPosition();
      homeOpener.current = opener;
    }
    history.pushState({ portfolioCaseBack: true }, '', localizedHref(workPath(next), getLocale()));
    show(next, 'link');
  }, [show]);

  useEffect(() => {
    const pop = () => {
      if (location.pathname !== previousPath.current) show(workFromPath(location.pathname), 'history');
    };
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    window.addEventListener('popstate', pop, true);
    return () => {
      window.removeEventListener('popstate', pop, true);
      history.scrollRestoration = previousRestoration;
    };
  }, [show]);

  useLayoutEffect(() => {
    const change = pending.current;
    pending.current = null;
    previousPath.current = location.pathname;
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = new URL(project ? workPath(project) : '/', canonical.href).href;

    if (project) document.documentElement.dataset.caseStudy = 'true';
    else delete document.documentElement.dataset.caseStudy;

    if (change && project) {
      const offset = change === 'history' ? history.state?.portfolioArticleY : 0;
      window.scrollTo({ top: Number.isFinite(offset) ? offset : 0, behavior: 'instant' });
      if (headingRef.current) focusWithoutScrolling(headingRef.current);
    } else if (change) {
      document.querySelector('.portfolio-home')?.setAttribute('data-returning', 'true');
      window.dispatchEvent(new Event(restoreSelection));
      const restored = change === 'history' ? savedPlace() : null;
      const element = restored?.element ?? homeDestination();
      if (element) {
        const destination = restored ?? { element };
        jumpToScene(destination);
        const opener = homeOpener.current;
        if (change === 'history' && opener?.isConnected && element.contains(opener)) focusWithoutScrolling(opener);
        else focusScene(destination);
      }
    }

    window.dispatchEvent(new Event(controlOverlayEvent));
  }, [project]);

  // Locale-only changes must not run the navigation/focus restoration effect.
  useLayoutEffect(() => {
    updatePageMetadata(locale, project);
    const skip = document.querySelector('.skip-link');
    if (skip) {
      skip.setAttribute('href', project ? '#case-content' : '#main-content');
      skip.textContent = locale === 'ru' ? 'Перейти к содержанию' : 'Skip to content';
    }
  }, [locale, project]);

  function handleLink(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin) return;
    const next = workFromPath(url.pathname);

    if (next && next !== project) {
      event.preventDefault();
      openCaseStudy(next, link);
    } else if (project && url.pathname === '/') {
      event.preventDefault();
      history.replaceState({ ...history.state, portfolioArticleY: window.scrollY }, '');
      if (link.hasAttribute('data-case-back') && history.state?.portfolioCaseBack) {
        history.back();
        return;
      }
      // A standalone article deliberately has no home scene or preloaded
      // gallery. Its first home visit must go through the real loader.
      // Returning to an already prepared home stays instant and in-document.
      if (!hasHome) {
        if (!url.searchParams.has('project')) url.searchParams.set('project', project.slug);
        location.assign(localizedHref(url.pathname + url.search + url.hash, getLocale()));
        return;
      }
      history.pushState({ portfolioWork: url.searchParams.get('project') ?? project.slug }, '', localizedHref('/' + url.hash, getLocale()));
      show(undefined, 'link');
    } else if (project && url.pathname === location.pathname && url.hash === '#case-study-top') {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      if (headingRef.current) focusWithoutScrolling(headingRef.current);
    }
  }

  return { project, hasHome, headingRef, handleLink, openCaseStudy };
}
