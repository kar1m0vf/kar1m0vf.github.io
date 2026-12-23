import { describe, expect, it } from 'vitest';
import { caseStudyTitle, selectedWork, workCopy, workPath } from '../../src/data/work';
import { pageMetadata } from '../../src/i18n/pageMetadata';

describe('public page metadata', () => {
  it('has useful Russian home metadata without changing the indexed URL or the brand image', () => {
    const en = pageMetadata('en'), ru = pageMetadata('ru');
    expect(ru.title).toContain('Камиль Керимов');
    expect(ru.shareDescription).toMatch(/метро/);
    expect(ru.canonical).toBe(en.canonical);
    expect(ru.image).toBe(en.image);
    expect(en.title).toBe('Kamil Kerimov — React & Python Software Engineer in Baku');
  });
  it.each(selectedWork)('preserves canonical and cover and follows the article copy for $slug', work => {
    const en = pageMetadata('en', work), ru = pageMetadata('ru', work);
    expect(en.title).toBe(caseStudyTitle(work));
    expect(ru.title).toContain(work.title);
    expect(ru.description).toBe(workCopy(work, 'ru').description);
    expect(ru.description).not.toBe(en.description);
    expect(ru.alt).toBe(workCopy(work, 'ru').alt);
    expect(ru.canonical).toBe('https://kamilkerimov.com' + workPath(work));
    expect(ru.image).toBe(en.image);
  });
});
