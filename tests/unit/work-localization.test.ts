import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SoundProvider } from '../../src/audio/SoundProvider';
import { WorkIndex } from '../../src/components/WorkIndex';
import { liveDemoHref, selectedWork, workCopy, workFromPath, workPath } from '../../src/data/work';
import { LocaleProvider, type Locale } from '../../src/i18n';

afterEach(() => vi.unstubAllGlobals());

describe('bilingual work index', () => {
  it('translates all five public copy fields for each project without replacing route identities', () => {
    for (const work of selectedWork) {
      const ru = workCopy(work, 'ru');
      for (const field of ['field', 'summary', 'question', 'description', 'alt'] as const) {
        expect(ru[field]).toMatch(/[А-Яа-яЁё]/u);
        expect(ru[field]).not.toBe(work[field]);
      }
      expect(workCopy(work, 'en')).toBe(work);
      expect(workFromPath(workPath(work))).toBe(work);
    }
  });

  it('preserves external URLs and deep links, opting into RU only on the two bilingual live demos', () => {
    for (const work of selectedWork) {
      expect(liveDemoHref(work, 'en')).toBe(work.demo);
      const link = liveDemoHref(work, 'ru');
      if (work.scene === 'raceflow' || work.scene === 'shadowops') {
        const url = new URL(link!);
        expect(url.searchParams.get('lang')).toBe('ru');
        expect(url.hash).toBe(new URL(work.demo!).hash);
      } else expect(link).toBe(work.demo);
    }
  });

  it('renders the same selected tab, its caption and accessible case link in either language', () => {
    const work = selectedWork.find(w => w.scene === 'abb')!;
    vi.stubGlobal('history', { state: { portfolioWork: work.slug } });
    const render = (locale: Locale) => renderToStaticMarkup(createElement(
      LocaleProvider, { locale }, createElement(SoundProvider, {}, createElement(WorkIndex))
    ));
    const ru = render('ru');
    expect(ru).toContain('aria-labelledby="tab-abb-digital-documents"');
    expect(ru).toContain('aria-label="О проекте ABB Digital Documents"');
    expect(ru).toContain('href="/work/abb-digital-documents/?lang=ru"');
    expect(ru).toContain(workCopy(work, 'ru').summary);
    expect(ru).not.toContain('Previous project');
    const en = render('en');
    expect(en).toContain(work.summary);
    expect(en).toContain('href="/work/abb-digital-documents/"');
    expect(en).toContain('aria-label="Previous project"');
  });
});
