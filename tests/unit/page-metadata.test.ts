import { describe, expect, it } from 'vitest';
import { caseStudyTitle, selectedWork, workCopy, workPath } from '../../src/data/work';
import { pageAlternates, pageMetadata, pageSchema } from '../../src/i18n/pageMetadata';

describe('public page metadata', () => {
  it('has useful Russian home metadata on its own canonical URL and with the existing brand image', () => {
    const en = pageMetadata('en'), ru = pageMetadata('ru');
    expect(ru.title).toContain('Камиль Керимов');
    expect(ru.shareDescription).toMatch(/метро/);
    expect(ru.canonical).toBe('https://kamilkerimov.com/ru/');
    expect(pageAlternates()).toEqual({ en: en.canonical, ru: ru.canonical, 'x-default': en.canonical });
    expect(pageSchema('ru')['@graph']).toEqual(expect.arrayContaining([expect.objectContaining({ '@type': 'ProfilePage', url: ru.canonical, inLanguage: 'ru' }), expect.objectContaining({ '@type': 'Person', alternateName: expect.arrayContaining(['Камиль Керимов', 'Kamil Karimov']) })]));
    expect(ru.image).toBe(en.image);
    expect(en.title).toBe('Kamil Kerimov — React & Python Software Engineer in Baku');
  });
  it.each(selectedWork)('localizes canonical, preserves cover and follows the article copy for $slug', work => {
    const en = pageMetadata('en', work), ru = pageMetadata('ru', work);
    expect(en.title).toBe(caseStudyTitle(work));
    expect(ru.title).toContain(work.title);
    expect(ru.description).toBe(workCopy(work, 'ru').description);
    expect(ru.description).not.toBe(en.description);
    expect(ru.alt).toBe(workCopy(work, 'ru').alt);
    expect(ru.canonical).toBe('https://kamilkerimov.com/ru' + workPath(work));
    expect(pageAlternates(work)).toEqual({ en: en.canonical, ru: ru.canonical, 'x-default': en.canonical });
    expect(pageSchema('ru', work)).toMatchObject({ url: ru.canonical, inLanguage: 'ru', description: ru.description });
    expect(ru.image).toBe(en.image);
  });
});
