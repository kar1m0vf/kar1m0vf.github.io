import { expect, test } from '@playwright/test';

test('a slow gallery image holds the opaque loader past 12 seconds', async ({ page }) => {
  test.setTimeout(45_000);
  let release!: () => void;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/media/nar/catalog-*', async route => { await blocked; await route.continue(); });
  try {
    const request = page.waitForRequest('**/media/nar/catalog-*');
    await page.goto('/#nar', { waitUntil: 'domcontentloaded' });
    await request;
    await expect(page.locator('.site')).toHaveAttribute('inert', '');
    // Exercise the previous real-time cutoff; do not advance the animation clock.
    await page.waitForTimeout(12_500);
    await expect(page.locator('.site-loader')).toHaveCSS('opacity', '1');
    await expect(page.locator('.site-loader--exit')).toHaveCount(0);
    await expect(page.locator('.site')).toHaveAttribute('inert', '');
    await expect(page.locator('.site-loader__readout output')).not.toHaveText('100%');
  } finally {
    release();
  }
  await expect(page.locator('.site')).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 });
  await expect(page.locator('#nar')).toBeInViewport();
});

test('required media failure offers a working text profile and a fresh retry', async ({ page }) => {
  await page.route('**/media/blaster/mini/drone.webp', route => route.abort());
  await page.goto('/#nar');
  const retry = page.getByRole('button', { name: 'Retry interactive version' });
  await expect(retry).toBeVisible();
  await expect(page.locator('.plain-profile article a')).toHaveCount(6);
  await expect(page.locator('.site, .site-loader')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-site-loading', 'true');
  await page.unroute('**/media/blaster/mini/drone.webp');
  await retry.click();
  await expect(page.locator('.site')).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 });
  await expect(page.locator('#nar')).toBeInViewport();
});

test('full-screen gallery, Next and zoom reuse the prepared photos', async ({ page }) => {
  test.setTimeout(50_000);
  const requests: string[] = [];
  page.on('request', request => {
    if (request.resourceType() === 'image') requests.push(request.url());
  });
  await page.goto('/#nar');
  await expect(page.locator('.site')).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 });
  const prepared = await page.locator('#nar .media-shot img, #blaster .media-shot img')
    .evaluateAll(nodes => nodes.map(node => {
      const image = node as HTMLImageElement;
      return image.complete && image.naturalWidth ? image.currentSrc : '';
    }));
  expect(new Set(prepared).size).toBe(6);
  expect(prepared).not.toContain('');
  requests.length = 0;
  for (const [index, section] of ['nar', 'blaster'].entries()) {
    await page.locator('#' + section + ' .media-shot').first().click();
    const dialog = page.getByRole('dialog', { name: /image viewer/i });
    const shown = dialog.locator('.media-lightbox__frame[data-current="true"] img');
    for (let frame = 0; frame < 3; frame++) {
      if (frame) await dialog.getByRole('button', { name: 'Next', exact: true }).click();
      await expect(shown).toHaveJSProperty('currentSrc', prepared[index * 3 + frame]);
      await expect(shown).toHaveJSProperty('complete', true);
    }
    await dialog.getByRole('button', { name: 'Zoom in', exact: true }).click();
    await expect(dialog.locator('output')).toHaveText('150%');
    await expect(shown).toHaveJSProperty('currentSrc', prepared[index * 3 + 2]);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  }
  expect(requests).toEqual([]);
});

test('the first jump from a direct article also waits for the complete home', async ({ page }) => {
  await page.goto('/work/nar-patisserie/');
  await expect(page.locator('.cover > button')).toBeEnabled();
  await expect(page.locator('.site-loader, .portfolio-home')).toHaveCount(0);
  let release!: () => void;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/media/nar/catalog-*', async route => { await blocked; await route.continue(); });
  const requested = page.waitForRequest('**/media/nar/catalog-*');
  const navigating = page.getByRole('link', { name: 'Try it on my site' }).click();
  try {
    await requested;
    await expect(page.locator('.site-loader')).toHaveCSS('opacity', '1');
    await expect(page.locator('.site')).toHaveAttribute('inert', '');
  } finally {
    release();
  }
  await navigating;
  await expect(page.locator('.site')).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 });
  await expect(page).toHaveURL(/\/#nar$/);
  await expect(page.locator('#nar')).toBeInViewport();
  await expect(page.locator('#work [role=tab][aria-selected=true]')).toHaveAccessibleName('Nar Patisserie');
});
