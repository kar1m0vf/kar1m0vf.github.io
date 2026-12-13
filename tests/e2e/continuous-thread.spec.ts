import { expect, test } from '@playwright/test';

test('one middle canvas follows project anchors and a reversible scroll passage', async ({ page }) => {
  await page.goto('/#connections');
  await expect(page.locator('.site-loader')).toHaveCount(0, { timeout: 20_000 });
  const canvas = page.locator('.continuity-canvas canvas');
  await expect(page.locator('.continuous-story')).toHaveAttribute('data-renderer', 'ready');
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toHaveAttribute('data-phase', 'connections');
  // Resolve document coordinates from the live rectangle, independent of containing blocks.
  await page.evaluate(() => {
    const el = document.getElementById('connections')!;
    window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * 0.55, behavior: 'instant' });
  });
  await expect(canvas).toHaveAttribute('data-phase', 'through');
  // The promised entrance is an actual camera traversal, not a shrinking or dropping spiral.
  await expect.poll(async () => Number(await canvas.getAttribute('data-camera-z'))).toBeLessThan(-20);
  await page.evaluate(() => {
    const el = document.getElementById('connections')!;
    window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * 0.72, behavior: 'instant' });
  });
  await expect(canvas).toHaveAttribute('data-phase', 'clearing');
  await page.evaluate(() => document.getElementById('connections')!.scrollIntoView({ behavior: 'instant' }));
  await expect(canvas).toHaveAttribute('data-phase', 'connections');
  await expect.poll(async () => Number(await canvas.getAttribute('data-camera-z'))).toBeGreaterThan(9);
  await page.getByRole('link', { name: 'Next · Baku RaceFlow' }).click();
  await expect(page).toHaveURL(/#raceflow$/);
  await expect(page.locator('#raceflow')).toBeInViewport();
  await expect(page.getByRole('slider', { name: 'Your target price', exact: true })).toBeAttached();
  await expect(canvas).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('middle content and the next-project link survive unavailable WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2' || type === 'webgl' || type === 'experimental-webgl') return null;
      return original.apply(this, [type, ...args] as Parameters<typeof original>);
    } as typeof original;
  });
  await page.goto('/#connections');
  await expect(page.locator('.site-loader')).toHaveCount(0, { timeout: 20_000 });
  await expect(page.locator('.continuous-story')).toHaveAttribute('data-renderer', 'fallback');
  await expect(page.locator('.thread-passage__sticky')).not.toHaveCSS('position', 'sticky');
  await page.getByRole('link', { name: 'Next · Baku RaceFlow' }).click();
  await expect(page).toHaveURL(/#raceflow$/);
  await expect(page.locator('#raceflow')).toBeInViewport();
  await page.goto('/#trendyol');
  await page.getByRole('slider', { name: 'Your target price', exact: true }).fill('1300');
  await expect(page.locator('.signal-world__outcome')).toContainText('Waiting for your check.');
  await page.getByRole('button', { name: 'Check price', exact: true }).click();
  await expect(page.locator('.signal-world')).toHaveAttribute('data-check-status', 'checking');
  await expect(page.locator('.signal-world')).toHaveAttribute('data-check-status', 'complete');
  await expect(page.locator('.signal-world__outcome')).toContainText('Quiet hours are on.');
  await expect(page.locator('.signal-world__outcome')).toContainText('07:00');
});
