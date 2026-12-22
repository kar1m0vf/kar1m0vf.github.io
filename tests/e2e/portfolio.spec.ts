import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

async function openPortfolio(page: Page, hash = '') {
  await page.goto('/' + hash);
  await expect(page.locator('.site')).toHaveAttribute('aria-busy', 'false', { timeout: 22_000 });
}

async function expectLoadedAndContained(image: Locator) {
  await image.scrollIntoViewIfNeeded();
  await expect(image).toBeVisible();
  await expect.poll(
    () => image.evaluate((node) => {
      const value = node as HTMLImageElement;
      return value.complete && value.naturalWidth > 0 && value.naturalHeight > 0;
    }),
    { message: 'project capture should finish loading' },
  ).toBe(true);
  await expect(image).toHaveCSS('object-fit', 'contain');

  const box = await image.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(0);
  expect(box?.height ?? 0).toBeGreaterThan(0);
}

test.describe('Kamil Kerimov portfolio', () => {
  test('renders the complete story and follows in-page navigation', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });

    await openPortfolio(page);

    await expect(page).toHaveTitle(/Kamil Kerimov/);
    await expect(page.getByRole('heading', { level: 1, name: 'Kamil Kerimov' })).toBeVisible();
    await expect(page.locator('#top .hero__role')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Nar Patisserie', exact: true })).toBeAttached();
    await expect(page.getByRole('heading', { name: 'Trendyol Price Tracker', exact: true })).toBeAttached();
    await expect(page.getByRole('heading', { level: 2, name: /^Blaster\s*Riven Orbit$/i })).toBeAttached();

    const primaryNav = page.getByRole('navigation', { name: 'Primary navigation' });
    if (await primaryNav.isVisible()) {
      await expect(primaryNav.getByRole('link', { name: 'Demos', exact: true })).toHaveAttribute('href', '#raceflow');
      await primaryNav.getByRole('link', { name: 'About', exact: true }).click();
    } else {
      await page.getByRole('button', { name: 'Open K Control' }).click();
      await page.getByRole('dialog').getByRole('link', { name: 'About', exact: true }).click();
    }
    await expect(page).toHaveURL(/#journey$/);
    const journey = page.locator('#journey');
    await expect(journey).toBeInViewport();
    await expect(journey.getByRole('heading', { level: 2, name: /Hi, I’m Kamil/i })).toBeVisible();
    await expect(journey.getByRole('tab', { name: 'Work' })).toHaveAttribute('aria-selected', 'true');

    expect(consoleErrors).toEqual([]);
  });

  test('exposes accessible project evidence and contact destinations', async ({ page }) => {
    await openPortfolio(page);

    await expect(page.getByAltText('Nar Patisserie home page').first()).toBeVisible();
    await expect(page.getByRole('link', { name: /View live demo/ })).toHaveAttribute('target', '_blank');
    await expect(page.getByRole('link', { name: /Open live bot/ })).toHaveAttribute('href', 'https://t.me/trendyolpw_bot');
    await expect(page.locator('#contact').getByRole('link', { name: /Email Kamil Kerimov/i }))
      .toHaveAttribute('href', 'mailto:hello@kamilkerimov.com');

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test('keeps project captures uncropped and opens the full-view gallery', async ({ page }) => {
    await openPortfolio(page, '#nar');

    const narCapture = page.locator('#nar .media-shot img').first();
    await expectLoadedAndContained(narCapture);

    await page.locator('#nar .media-shot').first().click();
    const lightbox = page.getByRole('dialog', { name: /image viewer/i });
    await expect(lightbox).toBeVisible();
    await expectLoadedAndContained(lightbox.locator('img'));
    await page.getByRole('button', { name: /close/i }).click();
    await expect(lightbox).toHaveCount(0);

    await page.locator('#blaster details.riven-notes > summary').click();
    const formation = page.locator('#blaster-escort');
    for (const label of ['Pincer', 'Escort relay']) {
      await formation.getByRole('button', {name: label, exact: true}).click();
      await expectLoadedAndContained(formation.locator('.riven-capture[data-shown="true"]'));
      await expect(formation.getByRole('button', {name: 'Open full view: ' + label})).toBeVisible();
    }
    const commander = page.locator('#blaster-commander');
    for (const [label, key] of [['Read the gap', 'carrier-corridor'], ['Hit the core', 'carrier-core']] as const) {
      await commander.getByRole('button', {name: label, exact: true}).click();
      await expectLoadedAndContained(commander.locator('[data-riven-frame="' + key + '"] img'));
    }
    await commander.getByRole('button', {name:'Open full view: Exposed core'}).click();
    await expect(lightbox).toBeVisible();
    await expect(lightbox.locator('.media-lightbox__frame[data-current="true"] img')).toHaveAttribute('src', /carrier-core\.webp$/);
    await page.goBack();
    await expect(lightbox).toHaveCount(0);
    await expect(commander.getByRole('button', {name:'Open full view: Exposed core'})).toBeFocused();
  });

  test('keeps the complete story with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openPortfolio(page);
    await expect.poll(() => page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    await expect(page.getByRole('heading', { level: 1, name: 'Kamil Kerimov' })).toBeVisible();
    await expect(page.locator('#work').getByRole('tab')).toHaveCount(6);
    await expect(page.locator('#journey').getByRole('tab')).toHaveCount(4);

    const blaster = page.locator('#blaster');
    await expect(blaster.getByRole('heading', { level: 2, name: /^Blaster\s*Riven Orbit$/i })).toBeAttached();
    await blaster.scrollIntoViewIfNeeded();
    const miniBlaster = blaster.locator('.mini-blaster');
    await expect(miniBlaster).toHaveAttribute('data-reduced-effects', 'true');
    await expect(miniBlaster.getByText('Reduced visual effects', { exact: true })).toBeVisible();
    await expect(page.locator('canvas:not([aria-hidden="true"])')).toHaveCount(0);
  });

  test('remains understandable without the decorative thread', async ({ page }) => {
    await openPortfolio(page);
    await page.addStyleTag({ content: '.thread-sculpture, .loop-trace, .contact__signal-canvas { display: none !important; }' });
    await expect(page.getByRole('heading', { level: 1, name: 'Kamil Kerimov' })).toBeVisible();
    await expect(page.locator('#top').getByText(/React.*Python/i)).toBeVisible();
    await expect(page.locator('#work').getByRole('heading', { level: 2, name: /Selected work/i })).toBeAttached();
    await expect(page.locator('#journey').getByRole('tabpanel')).toContainText('Baku Design Academy');
    await expect(page.locator('#contact').getByRole('link', { name: /Email Kamil Kerimov/i })).toBeAttached();
  });
});

test.describe('Mobile portfolio', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('opens the compact navigation and never overflows horizontally', async ({ page }) => {
    await openPortfolio(page);

    await expect(page.locator('.menu-button')).toHaveCount(0);
    const menu = page.getByRole('button', { name: 'Open K Control' });
    await expect(menu).toBeVisible();
    await menu.click();
    await expect(page.locator('.k-control__trigger')).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('dialog').getByRole('link', { name: 'Contact', exact: true }).click();
    await expect(page).toHaveURL(/#contact$/);

    const overflows = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflows).toBe(false);
  });
});
