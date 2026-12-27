import { describe, expect, it } from 'vitest';
import { selectedWork, workCopy, workPath } from '../../src/data/work';
import { pageAlternates, pageMetadata, pageSchema } from '../../src/i18n/pageMetadata';

const expectedNames = ['Baku RaceFlow', 'ABB Digital Documents', 'ShadowOps AI', 'Nar Patisserie', 'Price Tracker for Trendyol', 'Blaster: Riven Orbit'];

describe('public page metadata', () => {
  it('has useful home metadata on independent URLs with the existing brand image', () => {
    const en = pageMetadata('en'), ru = pageMetadata('ru');
    expect(ru.title).toContain('Камиль Керимов');
    expect(ru.shareDescription).toMatch(/метро/);
    expect(ru.canonical).toBe('https://kamilkerimov.com/ru/');
    expect(pageAlternates()).toEqual({ en: en.canonical, ru: ru.canonical, 'x-default': en.canonical });
    expect(ru.image).toBe(en.image);
    expect(en.title).toContain('Kamil Kerimov');
    expect(en.title).toContain('React & Python');
  });

  it('uses the same verified person, aliases and portrait across both language versions', () => {
    const en = pageSchema('en')['@graph'];
    const ru = pageSchema('ru')['@graph'];
    for (const [locale, graph] of [['en', en], ['ru', ru]] as const) {
      expect(graph).toEqual(expect.arrayContaining([
        expect.objectContaining({ '@type': 'ProfilePage', url: pageMetadata(locale).canonical, inLanguage: locale }),
        expect.objectContaining({
          '@type': 'Person',
          '@id': 'https://kamilkerimov.com/#person',
          name: 'Kamil Kerimov',
          alternateName: expect.arrayContaining(['Камиль Керимов', 'Kamil Karimov', 'Kamil Kərimov']),
          image: 'https://avatars.githubusercontent.com/u/188918175?v=4',
          sameAs: expect.arrayContaining(['https://github.com/kar1m0vf', 'https://www.behance.net/e9b03494']),
        }),
      ]));
    }
  });

  it('uses unique titles and descriptions across all 14 indexable documents', () => {
    const metadata = [undefined, ...selectedWork].flatMap(work => ['en','ru'].map(locale => pageMetadata(locale as 'en'|'ru', work)));
    expect(new Set(metadata.map(meta => meta.title)).size).toBe(14);
    expect(new Set(metadata.map(meta => meta.description)).size).toBe(14);
    for (const meta of metadata) {
      expect(meta.title.length).toBeLessThan(75);
      expect(meta.description.length).toBeLessThan(170);
    }
  });

  it.each(selectedWork)('localizes metadata and canonical, preserves the cover, and describes the real case path for $slug', work => {
    const en = pageMetadata('en', work), ru = pageMetadata('ru', work);
    const name = expectedNames[selectedWork.indexOf(work)];
    expect(en.title).toContain(name);
    expect(ru.title).toContain(name);
    expect(ru.description).not.toBe(en.description);
    expect(ru.alt).toBe(workCopy(work, 'ru').alt);
    expect(ru.canonical).toBe('https://kamilkerimov.com/ru' + workPath(work));
    expect(pageAlternates(work)).toEqual({ en: en.canonical, ru: ru.canonical, 'x-default': en.canonical });
    expect(ru.image).toBe(en.image);
    for (const [locale, meta] of [['en', en], ['ru', ru]] as const) {
      const graph = pageSchema(locale, work)['@graph'];
      expect(graph).toEqual(expect.arrayContaining([
        expect.objectContaining({
          '@type': 'Article', url: meta.canonical, headline: work.title, inLanguage: locale, description: meta.description,
          author: expect.objectContaining({ '@id': 'https://kamilkerimov.com/#person', name: 'Kamil Kerimov' }),
          about: expect.objectContaining({ name }),
        }),
        expect.objectContaining({ '@type': 'BreadcrumbList',
          itemListElement: [
            expect.objectContaining({ position: 1, item: pageMetadata(locale).canonical }),
            expect.objectContaining({ position: 2, item: meta.canonical, name: work.title }),
          ],
        }),
      ]));
    }
  });
});
