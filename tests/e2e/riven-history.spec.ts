import { expect, test, type Page } from '@playwright/test';

for (const [target, phase] of [[.68, 'recover'], [.81, 'orbit']] as const) {
  test(`Back returns to the same Blaster passage frame after Skip and a viewport change (${phase})`, async ({ page }) => {
    await checkHistory(page, target, phase);
  });
}

async function checkHistory(page: Page, target: number, phase: string) {
  await page.setViewportSize({ width: 320, height: 568 });
  // Navigation must restore the same HTML/CSS frame independently of GPU startup.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return /webgl/i.test(type) ? null : getContext.apply(this, [type, ...args] as Parameters<typeof getContext>);
    } as typeof getContext;
  });
  await page.goto('/#blaster-passage');
  await expect(page.locator('.site')).toHaveAttribute('aria-busy', 'false', { timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);

  const passage = page.locator('#blaster-passage');
  const progress = async () => Number(await passage.getAttribute('data-riven-progress'));
  await passage.evaluate((section, fraction) => {
    const box = section.getBoundingClientRect();
    const frame = section.querySelector('.riven-passage__stage')!.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + box.top + (box.height - frame.height) * fraction, behavior: 'instant' });
  }, target);
  await expect.poll(async () => Math.abs(await progress() - target)).toBeLessThan(.004);
  await expect(passage).toHaveAttribute('data-riven-phase', phase);
  const original = await progress();

  const heroTop = () => page.locator('#blaster').evaluate(e => e.getBoundingClientRect().top);
  // In orbit the covered hero is above the generic history cutoff even
  // though the pinned frame still owns the viewport.
  if (phase === 'orbit') expect(await heroTop()).toBeLessThan(568 * .42);
  await passage.getByRole('link', { name: 'Skip to Blaster' }).click();
  await expect(page).toHaveURL(/#blaster$/);
  // Give the orientation hook one frame to record the new chapter.
  await page.evaluate(() => new Promise<void>(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  }));
  await page.setViewportSize({ width: 568, height: 320 });
  await expect.poll(() => page.evaluate(() => window.innerHeight)).toBe(320);
  await expect.poll(async () => Math.abs(await heroTop())).toBeLessThan(2);

  await page.goBack();
  await expect(page).toHaveURL(/#blaster-passage$/);
  await expect.poll(async () => Math.abs(await progress() - original)).toBeLessThan(.006);
  await expect(passage).toHaveAttribute('data-riven-phase', phase);
  await expect(page.locator('#riven-passage-heading')).toBeFocused();

  // A delayed orientation correction must not undo Back after the 750 ms settling window.
  await page.waitForTimeout(900);
  expect(Math.abs(await progress() - original)).toBeLessThan(.006);

  await page.goForward();
  await expect(page).toHaveURL(/#blaster$/);
  await expect.poll(async () => Math.abs(await heroTop())).toBeLessThan(2);
}

test('a tap still reaches Next when the last Trendyol frame is held on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/#trendyol');
  await expect(page.locator('.site')).toHaveAttribute('aria-busy', 'false', { timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  const next = page.locator('#trendyol a[data-riven-passage]');
  const passage = page.locator('#blaster-passage');
  await passage.evaluate(section => {
    const { top, height } = section.getBoundingClientRect();
    const travel = height - section.querySelector('.riven-passage__stage')!.getBoundingClientRect().height;
    window.scrollTo({ top: scrollY + top + .065 * travel, behavior: 'instant' });
  });
  await expect(passage).toHaveAttribute('data-riven-pinned', '');
  await expect.poll(() => next.evaluate(link => {
    const { x, y, width, height } = link.getBoundingClientRect();
    return link.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  })).toBe(true);
  await next.click();
  await expect(page).toHaveURL(/#blaster-passage$/);
});
