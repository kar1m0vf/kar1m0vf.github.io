import { expect, test } from '@playwright/test';

const extraImage = /\/media\/case\/(?:nar|raceflow|shadowops)\//;

test('extra case photos load on request, not with the article or portfolio intro', async ({ page }) => {
  test.setTimeout(55_000);
  const requested: string[] = [];
  page.on('request', request => {
    if (extraImage.test(request.url())) requested.push(request.url());
  });

  await page.goto('/#nar');
  await expect(page.locator('.site')).toHaveAttribute('aria-busy', 'false', { timeout: 25_000 });
  expect(requested).toEqual([]);

  for (const [slug, count] of [['baku-raceflow', 3], ['shadowops', 3], ['nar-patisserie', 5]] as const) {
    requested.length = 0;
    await page.goto(`/work/${slug}/`);
    const cover = page.locator('.cover > button img');
    await expect.poll(() => cover.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const source = await cover.evaluate(image => (image as HTMLImageElement).currentSrc);
    expect(source).not.toMatch(extraImage);
    const opener = page.locator('.cover > button');
    await expect(opener).toBeEnabled();
    await expect(page.locator('meta[property="og:image"]')).not.toHaveAttribute('content', extraImage);
    expect(requested).toEqual([]);

    await opener.click();
    const dialog = page.getByRole('dialog', { name: /image viewer/i });
    const visible = dialog.locator('.media-lightbox__frame[data-current="true"]');
    await expect(visible.locator('img')).toHaveJSProperty('currentSrc', source);
    expect(requested).toEqual([]);

    // First -> last wraps. Only the requested new photo is fetched.
    await dialog.getByRole('button', { name: 'Previous' }).click();
    await expect(visible).toHaveAttribute('data-photo-index', String(count - 1));
    await expect(visible.locator('img')).toHaveJSProperty('complete', true);
    await expect.poll(() => visible.locator('img').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    expect(requested).toHaveLength(1);
    const requestedImage = requested[0]!;
    await expect(visible.locator('img')).toHaveJSProperty('currentSrc', requestedImage);

    await dialog.getByRole('button', { name: 'Zoom in' }).click();
    await expect(dialog.locator('output')).toHaveText('150%');
    expect(requested).toEqual([requestedImage]);
    // Last -> first wraps to the original cover, even from a zoomed photo.
    await dialog.getByRole('button', { name: 'Next' }).click();
    await expect(visible).toHaveAttribute('data-photo-index', '0');
    await expect(visible.locator('img')).toHaveJSProperty('currentSrc', source);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  }
});

test.describe('Touch', () => {
  test.use({ hasTouch: true });

  test('swipe from a case cover to a new photograph, and back', async ({ page }) => {
    await page.goto('/work/baku-raceflow/');
    await page.locator('.cover > button').tap();
    const dialog = page.getByRole('dialog', { name: /image viewer/i });
    const fitted = () => dialog.locator('.media-lightbox__frame[data-current="true"] .media-lightbox__image');
    const cdp = await page.context().newCDPSession(page);
    const swipe = async (next: boolean) => {
      await expect(fitted()).toHaveAttribute('data-zoom', '1');
      const box = (await fitted().boundingBox())!;
      const point = (fraction: number) => ({ x: box.x + box.width * fraction, y: box.y + box.height / 2 });
      const travel = next ? [.78, .64, .5, .36, .22] : [.22, .36, .5, .64, .78];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(travel[0]!)] });
      for (const part of travel.slice(1)) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(part)] });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    try {
      await swipe(true);
      await expect(dialog.locator('.media-lightbox__footer')).toContainText('02 / 03');
      await swipe(false);
      await expect(dialog.locator('.media-lightbox__footer')).toContainText('01 / 03');
    } finally {
      await cdp.detach();
    }
  });
});
