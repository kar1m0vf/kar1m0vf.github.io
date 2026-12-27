import { expect, test, type Page } from '@playwright/test';
import { repositoryUrl, selectedWork, workPath } from '../../src/data/work';

async function openIndex(page: Page) {
  await page.goto('/#work');
  await expect(page.locator('.site')).toHaveAttribute('aria-busy', 'false', { timeout: 22_000 });
  const work = page.locator('#work');
  await expect(work).toBeInViewport();
  await expect(work.getByRole('tab')).toHaveCount(6);
  return work;
}

test('project tabs, arrows and demo links follow the same selection', async ({ page }) => {
  // Allow the full keyboard and click sequence on mobile without extending individual assertions.
  test.setTimeout(60_000);
  const work = await openIndex(page);
  const checkSelection = async (index: number) => {
    const project = selectedWork[index]!;
    const selected = work.getByRole('tab', { selected: true });
    await expect(selected).toHaveAccessibleName(project.title);
    await expect(selected).toHaveAttribute('tabindex', '0');
    await expect(work.getByRole('link', { name: 'Case study', exact: true })).toHaveAttribute('href', workPath(project));
    if (project.scene) {
      await expect(work.getByRole('link', { name: 'Try it here' })).toHaveAttribute('href', '#' + project.scene);
    }
  };
  await checkSelection(0);
  await work.getByRole('button', { name: 'Previous project' }).click();
  await checkSelection(5);
  await work.getByRole('button', { name: 'Next project' }).click();
  await checkSelection(0);
  await work.getByRole('tab', { name: 'Baku RaceFlow' }).press('ArrowRight');
  await checkSelection(1);
  await expect(work.getByRole('tab', { selected: true })).toBeFocused();
  await page.keyboard.press('End');
  await checkSelection(5);
  await page.keyboard.press('ArrowLeft');
  await checkSelection(4);
  await page.keyboard.press('Home');
  await checkSelection(0);
  await work.getByRole('tab', { name: 'Nar Patisserie' }).click();
  await checkSelection(3);
  await work.getByRole('link', { name: 'Try it here' }).click();
  await expect(page).toHaveURL(/#nar$/);
  await expect(page.locator('#nar')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test.describe('Touch navigation', () => {
  test.use({ hasTouch: true });

  for (const [initial, target] of [[0, 1], [2, 3]]) {
    const startingProject = selectedWork[initial]!;
    const nextProject = selectedWork[target]!;
    test(`a touch swipe previews ${nextProject.title} and one tap opens only its case study`, async ({ page }) => {
      test.setTimeout(60_000);
      const work = await openIndex(page);
      if (initial !== 0) await work.getByRole('tab', { name: startingProject.title }).tap();
      const stage = work.locator('.work-index__stage');
      await stage.scrollIntoViewIfNeeded();
      const box = (await stage.boundingBox())!;
      const session = await page.context().newCDPSession(page);
      const point = (fraction: number) => ({ x: box.x + box.width * fraction, y: box.y + box.height / 2 });
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(.8)] });
      for (const x of [.7, .55, .4, .2]) {
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(x)] });
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await session.detach();
      await expect(work.getByRole('tab', { selected: true })).toHaveAccessibleName(nextProject.title);
      await expect(page).toHaveURL(/#work$/);

      const previousHistoryLength = await page.evaluate(() => history.length);
      await stage.tap();
      await expect(page).toHaveURL(workPath(nextProject));
      await expect(page.getByRole('dialog', { name: /image viewer/i })).toHaveCount(0);
      await expect(page.getByRole('heading', { level: 1, name: nextProject.title })).toBeFocused();
      expect(await page.evaluate(() => history.length)).toBe(previousHistoryLength + 1);

      await page.goBack();
      await expect(page).toHaveURL(/#work$/);
      await expect(work.getByRole('tab', { selected: true })).toHaveAccessibleName(nextProject.title);
    });
  }
});

test.describe('Static project pages', () => {
  test.use({ javaScriptEnabled: false });

  test('all six case studies are reachable, readable and listed in the sitemap without JavaScript', async ({ page, request }) => {
    const origin = 'https://kamilkerimov.com';
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.ok()).toBe(true);
    const xml = await sitemap.text();
    expect(xml).toContain('<loc>' + origin + '/</loc>');
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kamil Kerimov');
    const links = page.locator('main article a');
    await expect(links).toHaveCount(6);
    const paths = await links.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
    expect(paths).toEqual(selectedWork.map(workPath));
    for (const [index, project] of selectedWork.entries()) {
      const canonical = origin + workPath(project);
      expect(xml).toContain('<loc>' + canonical + '</loc>');
      const response = await page.goto(paths[index]!);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(project.title);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical);
      const schema = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
      const data = schema['@graph'].find((item: {'@type':string}) => item['@type'] === 'Article');
      expect(data).toMatchObject({
        '@type': 'Article', url: canonical, headline: project.title,
        author: { name: 'Kamil Kerimov' }, about: { codeRepository: repositoryUrl(project) },
      });
      await expect(page.getByRole('navigation', { name: 'Project links' }).getByRole('link', { name: /GitHub/ }))
        .toHaveAttribute('href', repositoryUrl(project));
      const nextProject = selectedWork[(index + 1) % selectedWork.length]!;
      await expect(page.getByRole('link', { name: /Next project/i })).toHaveAttribute('href', workPath(nextProject));
      await expect(page.locator('header a[href="/?project=' + project.slug + '#work"]')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Back', exact: true })).toHaveAttribute('href', '/?project=' + project.slug + '#work');
      await expect(page.getByRole('navigation', { name: 'Professional profiles' })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    }
  });
});
