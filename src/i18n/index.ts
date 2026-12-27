import { createContext, createElement, useContext, useSyncExternalStore, type ReactNode } from 'react';

import { flushSync } from 'react-dom';
import { captureLocaleAnchor } from './scrollAnchor';
import { isPortfolioPath, localizedPath, pathLocale } from './paths';

export type Locale = 'en' | 'ru';
export const localeStorageKey = 'portfolio:locale:v1';
export const localeChangeEvent = 'portfolio:locale-change';
const referenceOrigin = 'https://kamilkerimov.com';
const supported = (value: unknown): value is Locale => value === 'en' || value === 'ru';

export function resolveLocale(search: string, stored?: string | null, pathname = '/'): Locale {
  const requested = new URLSearchParams(search).get('lang');
  return supported(requested) ? requested : pathLocale(pathname) ?? (supported(stored) ? stored : 'en');
}

export function text<T>(locale: Locale, english: T, russian: T): T {
  return locale === 'ru' ? russian : english;
}

/** Only the portfolio's own pages are localized. Its same-origin project apps and external links own their locales. */
export function localizedHref(href: string, locale: Locale = getLocale()): string {
  if (href.startsWith('#') || !href || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) return href;
  const base = typeof window === 'undefined' ? referenceOrigin + '/' : window.location.href;
  let url: URL;
  try { url = new URL(href, base); } catch { return href; }
  if (!isPortfolioPath(url.pathname)) return href;
  url.pathname = localizedPath(url.pathname, locale);
  url.searchParams.delete('lang');
  return url.pathname + url.search + url.hash;
}

let active: Locale = 'en';
let started = false;
const listeners = new Set<() => void>();
const staticLocale = createContext<Locale | null>(null);

function readStored(): string | null {
  try { return window.localStorage.getItem(localeStorageKey); }
  catch { return null; }
}

function persist(locale: Locale) {
  try { window.localStorage.setItem(localeStorageKey, locale); } catch { /* optional storage */ }
}

function alignURL(locale: Locale) {
  const address = localizedHref(location.pathname + location.search + location.hash, locale);
  if (address !== location.pathname + location.search + location.hash) {
    // The language is a preference, not a new history step. Preserve overlay,
    // scene, media and Back restoration IDs in the current entry.
    try { history.replaceState(history.state, '', address); } catch { /* sandbox/private-mode history */ }
  }
}

function apply(locale: Locale, updateAddress: boolean) {
  if (updateAddress) alignURL(locale);
  document.documentElement.lang = locale;
  if (active === locale) return;
  active = locale;
  for (const listener of listeners) listener();
  window.dispatchEvent(new CustomEvent(localeChangeEvent, { detail: locale }));
}

/** Once per interactive document, before React or a canvas takes its first snapshot. */
export function initializeLocale() {
  if (started || typeof window === 'undefined') return;
  started = true;
  const syncAddress = () => {
    const explicit = new URLSearchParams(location.search).get('lang');
    const next = resolveLocale(location.search, readStored() ?? active, location.pathname);
    if (supported(explicit) || pathLocale(location.pathname)) persist(next);
    // Normalize legacy ?lang links while retaining selection queries, hashes
    // and history state. A direct Russian URL always overrides stored English.
    apply(next, true);
  };
  syncAddress();
  // Each same-document entry was created in the language active at that time.
  // Returning to a project after changing language must not undo that choice.
  // A new document (including a pasted, shared URL) resolves its own query.
  window.addEventListener('popstate', () => apply(active, true), true);
  window.addEventListener('storage', event => {
    if (event.key === localeStorageKey && supported(event.newValue)) apply(event.newValue, true);
  });
}

export function getLocale(): Locale {
  return active;
}

export function setLocale(locale: Locale) {
  if (!supported(locale) || typeof window === 'undefined') return;
  initializeLocale();
  persist(locale);
  if (locale === active) { alignURL(locale); return; }
  const restore = captureLocaleAnchor();
  // React must finish the locale commit before measuring the new layout. No
  // remount, delayed scroll correction, change of focus, or reset of a demo.
  flushSync(() => apply(locale, true));
  restore?.();
}

export function subscribeLocale(notify: () => void) {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

const options = Object.freeze({
  en: { locale: 'en' as const, setLocale, t: <T,>(en: T, _ru: T) => en },
  ru: { locale: 'ru' as const, setLocale, t: <T,>(_en: T, ru: T) => ru },
});

export function LocaleProvider({ locale, children }: { locale: Locale; children?: ReactNode }) {
  return createElement(staticLocale.Provider, { value: locale }, children);
}

export function useLocale() {
  const forced = useContext(staticLocale);
  const live = useSyncExternalStore(subscribeLocale, getLocale, () => forced ?? 'en');
  return options[forced ?? live];
}
