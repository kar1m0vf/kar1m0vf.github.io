import { expect, test } from '@playwright/test';
import { selectedWork, workCopy, workPath } from '../../src/data/work';
import { pageAlternates, pageMetadata } from '../../src/i18n/pageMetadata';

test.use({ javaScriptEnabled: false });

test('the sitemap and all 14 static documents identify reciprocal language URLs', async ({ page, request }) => {
  test.setTimeout(90_000);
  const pages = [undefined, ...selectedWork];
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  const xml = await sitemap.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  const expected = pages.flatMap(work => ['en','ru'].map(locale => pageMetadata(locale as 'en'|'ru', work).canonical));
  expect(locs).toEqual(expected);
  expect(new Set(locs).size).toBe(14);
  for (const work of pages) {
    for (const locale of ['en','ru'] as const) {
      const meta = pageMetadata(locale, work);
      const response = await page.goto(new URL(meta.canonical).pathname);
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang',locale);
      await expect(page).toHaveTitle(meta.title);
      await expect(page.locator('meta[name=description]')).toHaveAttribute('content',meta.description);
      await expect(page.locator('link[rel=canonical]')).toHaveCount(1);
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',meta.canonical);
      await expect(page.locator('link[rel=alternate][hreflang]')).toHaveCount(3);
      for (const [lang,href] of Object.entries(pageAlternates(work))) {
        await expect(page.locator('link[rel=alternate][hreflang="'+lang+'"]')).toHaveAttribute('href',href);
      }
      const jsonLD = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
      const entity = jsonLD['@graph'].find((item: {'@type':string}) => item['@type'] === (work ? 'Article' : 'ProfilePage'));
      expect(entity).toMatchObject({ url: meta.canonical, inLanguage: locale });
      if (work) {
        const breadcrumb = jsonLD['@graph'].find((item: {'@type':string}) => item['@type'] === 'BreadcrumbList');
        expect(breadcrumb.itemListElement).toMatchObject([
          { position: 1, item: pageMetadata(locale).canonical },
          { position: 2, item: meta.canonical },
        ]);
        await expect(page.locator('h1')).toHaveText(work.title);
        await expect(page.locator('.lead')).toHaveText(workCopy(work, locale).description);
      } else {
        await expect(page.locator('h1')).toHaveText(locale === 'ru' ? 'Камиль Керимов' : 'Kamil Kerimov');
        const links = page.locator('main article h3 a');
        expect(await links.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')))).toEqual(
          selectedWork.map(work => (locale === 'ru' ? '/ru' : '') + workPath(work))
        );
      }
    }
  }
});
