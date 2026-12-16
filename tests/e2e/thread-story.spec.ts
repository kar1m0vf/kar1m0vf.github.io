import { expect, test } from '@playwright/test';

test.describe('The opening sculpture', () => {
  test('renders WebGL and follows the story in both scroll directions', async ({ page }) => {
    // This complete WebGL trip runs on software rendering in CI. Keep each assertion bounded.
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    await expect(page.locator('.site-loader')).toHaveCount(0, { timeout: 20_000 });
    await expect(page.locator('#top .thread-sculpture')).toHaveAttribute('data-renderer', 'ready');
    const canvas = page.locator('#top .thread-sculpture canvas');
    await expect(canvas).toHaveAttribute('data-phase', 'monogram');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const profile = page.getByRole('navigation', { name: 'Profile links' });
    await expect(profile.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', /^https:\/\/github\.com\/kar1m0vf\/?$/);
    await expect(profile.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', /^https:\/\/www\.linkedin\.com\/in\/kamil-kerimov\/?$/);
    await expect(profile.getByRole('link', { name: 'About me' })).toHaveAttribute('href', '#journey');
    const intro = page.locator('#top');
    const scrollToProgress = (progress: number) => intro.evaluate((node, value) => {
      window.scrollTo({ top: value * node.getBoundingClientRect().height, behavior: 'instant' });
    }, progress);
    await scrollToProgress(.45);
    await expect(canvas).toHaveAttribute('data-phase', 'unfold');
    await scrollToProgress(.81);
    await expect(canvas).toHaveAttribute('data-phase', 'passage');
    await expect(page.locator('#work')).toBeInViewport();
    await scrollToProgress(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
    await expect(canvas).toHaveAttribute('data-phase', 'monogram');
    await page.getByRole('link', { name: 'Explore my work' }).click();
    await expect(page).toHaveURL(/#work$/);
    await expect(page.locator('#work')).toBeInViewport();
    await expect(page.locator('#work h2').first()).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    expect(errors).toEqual([]);
  });

  test('keeps the introduction usable when WebGL is unavailable', async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type === 'webgl2' || type === 'webgl') return null;
        return Reflect.apply(original, this, [type, ...args]);
      } as typeof original;
    });
    await page.goto('/');
    await expect(page.locator('#top .thread-sculpture')).toHaveAttribute('data-renderer', 'fallback', { timeout: 20_000 });
    await expect(page.locator('#top .thread-sculpture__fallback')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('link', { name: 'Explore my work' }).click();
    await expect(page.locator('#work')).toBeInViewport();
    await page.locator('#work').getByRole('tab', { name: 'ShadowOps' }).click();
    await expect(page.locator('#work').getByRole('link', { name: 'Case study', exact: true })).toHaveAttribute('href', '/work/shadowops/');
  });

  test('offers a short introduction and immediate work access with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('.site-loader')).toHaveCount(0, { timeout: 20_000 });
    await expect(page.locator('.thread-story__sticky')).toHaveCSS('position', 'relative');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const workLink = page.getByRole('link', { name: 'Explore my work' });
    await expect(workLink).toBeInViewport();
    await workLink.click();
    await expect(page.locator('#work')).toBeInViewport();
    await expect(page.locator('#work').getByRole('tab', { selected: true })).toHaveAccessibleName('Baku RaceFlow');
    await expect(page.locator('.scene-transition')).toBeHidden();
  });
});
