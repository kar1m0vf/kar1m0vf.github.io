import { describe, expect, it } from 'vitest';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { localizedPath, portfolioPath, isPortfolioHome } from '../../src/i18n/paths';
import { LocaleProvider, localizedHref, resolveLocale, text, useLocale } from '../../src/i18n';

describe('portfolio locale resolution', () => {
  it('defaults to English; unrecognized values cannot turn on another language', () => {
    expect(resolveLocale('')).toBe('en');
    expect(resolveLocale('?lang=az', 'az')).toBe('en');
    expect(resolveLocale('?lang=fr', 'ru')).toBe('ru');
    expect(resolveLocale('', 'ru')).toBe('ru');
  });
  it('honors either explicit language before stored preferences', () => {
    expect(resolveLocale('?project=abb&lang=en', 'ru')).toBe('en');
    expect(resolveLocale('?project=abb&lang=ru', 'en')).toBe('ru');
  });
  it('composes a canonical locale path without losing case, filters or hashes', () => {
    expect(localizedHref('/?project=raceflow#work', 'ru')).toBe('/ru/?project=raceflow#work');
    expect(localizedHref('/work/blaster/?lang=en#case-content', 'ru')).toBe('/ru/work/blaster/#case-content');
    expect(localizedHref('/?project=raceflow&lang=ru#work', 'en')).toBe('/?project=raceflow#work');
    expect(localizedHref(localizedHref('/work/blaster/', 'ru'), 'ru')).toBe('/ru/work/blaster/');
  });
  it('resolves an explicit Russian path before saved preferences and strips only portfolio language prefixes', () => {
    expect(resolveLocale('', 'en', '/ru/')).toBe('ru');
    expect(resolveLocale('', 'en', '/ru/work/blaster/')).toBe('ru');
    expect(resolveLocale('?lang=en', 'ru', '/ru/')).toBe('en');
    expect(localizedHref('/ru/work/blaster/#case-content', 'en')).toBe('/work/blaster/#case-content');
    expect(portfolioPath('/ru/work/blaster')).toBe('/work/blaster/');
    expect(portfolioPath('/ru/other-app/')).toBe('/ru/other-app/');
    expect(isPortfolioHome('/ru/')).toBe(true);
    expect(isPortfolioHome('/ru/index.html')).toBe(true);
    expect(resolveLocale('', 'en', '/ru/index.html')).toBe('ru');
    expect(localizedHref('/ru/work/blaster/index.html#case-content', 'ru')).toBe('/ru/work/blaster/#case-content');
    expect(localizedPath('/ru/work/blaster/', 'ru')).toBe('/ru/work/blaster/');
  });
  it('never decorates fragments, other applications, downloads or external links', () => {
    for (const href of ['#work','/abb-digital-documents-demo/#/documents','/resume.pdf','//example.com','https://example.com','mailto:person@example.com']) {
      expect(localizedHref(href, 'ru')).toBe(href);
    }
  });
  it('provides deterministic, isolated server snapshots for static cases and fallback profiles', () => {
    function Label() { const { locale, t } = useLocale(); return createElement('p', { lang: locale }, t('View work', 'К проектам')); }
    const staticPages = createElement(Fragment, {}, createElement(LocaleProvider, { locale:'ru' }, createElement(Label)), createElement(Label));
    expect(renderToStaticMarkup(staticPages)).toBe('<p lang="ru">К проектам</p><p lang="en">View work</p>');
    expect(text('ru', ['1','2'], ['один','два'])).toEqual(['один','два']);
  });
});
