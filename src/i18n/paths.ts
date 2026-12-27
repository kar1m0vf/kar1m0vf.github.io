import type { Locale } from './index';

/** Locale changes a public URL, never the identity of its currently mounted scene. */
export function portfolioPath(path: string): string {
  // GitHub Pages also serves explicit index.html addresses. Consolidate those
  // aliases so they keep the right scene, language and canonical URL.
  const directory = /^\/(?:ru\/)?(?:work\/[^/]+\/)?index\.html$/.test(path)
    ? path.slice(0, -'index.html'.length) : path;
  const unlocalized = directory === '/ru' || directory === '/ru/' ? '/'
    : /^\/ru\/work\/[^/]+\/?$/.test(directory) ? directory.slice(3) : directory;
  return /^\/work\/[^/]+$/.test(unlocalized) ? unlocalized + '/' : unlocalized;
}

export const isPortfolioHome = (path: string) => portfolioPath(path) === '/';
export const isPortfolioPath = (path: string) => isPortfolioHome(path) || /^\/work\/[^/]+\/$/.test(portfolioPath(path));
export const pathLocale = (path: string): Locale | undefined =>
  isPortfolioPath(path) && (path === '/ru' || path.startsWith('/ru/')) ? 'ru' : undefined;

export function localizedPath(path: string, locale: Locale): string {
  if (!isPortfolioPath(path)) return path;
  const base = portfolioPath(path);
  return locale === 'ru' ? '/ru' + base : base;
}
