import { expect, test, type Page } from '@playwright/test';

async function scrollGate(page: Page, fraction: number) {
  await page.locator('#blaster-passage').evaluate((section, p) => {
    const bounds = section.getBoundingClientRect();
    const stage = section.querySelector('.riven-passage__stage')!.getBoundingClientRect();
    scrollTo({ top: scrollY + bounds.top + (bounds.height-stage.height)*p, behavior: 'instant' });
  }, fraction);
  await expect.poll(async () => Number(await page.locator('#blaster-passage').getAttribute('data-riven-progress'))).toBeCloseTo(fraction, 2);
}

async function scrollFlight(page: Page, fraction: number) {
  await page.locator('.flight').evaluate((section, p) => {
    const bounds = section.getBoundingClientRect();
    const pin = section.querySelector('.flight__pin')!.getBoundingClientRect();
    scrollTo({ top: scrollY + bounds.top + (bounds.height-pin.height)*p, behavior: 'instant' });
  }, fraction);
}

const gateBytes = (page: Page) => page.locator('#blaster-passage canvas').evaluateAll(cs => cs.reduce((n,c) => n+(c as HTMLCanvasElement).width*(c as HTMLCanvasElement).height*4,0));

test('mobile releases the gate and distant intro before allocating Vanguard, and reverses repeatedly', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-mobile', 'Mobile memory budget');
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 393, height: 852 });
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/#trendyol');
  const site = page.locator('.site');
  await expect(site).toHaveAttribute('aria-busy', 'false', {timeout:45_000});
  const intro = page.locator('[data-framing="intro"] canvas');
  const vanguard = page.locator('[data-riven-vanguard]');
  const lancer = page.locator('#contact canvas[data-model="lancer"]');
  const gpu = page.locator('.thread-sculpture__canvas canvas, .continuity-canvas canvas');
  await expect(intro).toHaveCount(0);
  await expect(lancer).toHaveCount(0); // No distant contact context or bloom pyramid.
  for (let i=0;i<3;i++) {
    await scrollGate(page,.65);
    await expect.poll(() => gateBytes(page)).toBeGreaterThan(0);
    await expect(vanguard.locator('canvas')).toHaveCount(0);
    await scrollGate(page,.98);
    await expect.poll(() => gateBytes(page)).toBe(0);
    // During the enlarged approach, only the existing poster travels and
    // scenery is painted into a viewport-sized canvas, never a huge layer.
    for (const p of [.025,.08,.14]) {
      await scrollFlight(page,p);
      await expect(page.locator('.flight')).toHaveAttribute('data-mobile-canvas','');
      await expect(page.locator('.flight')).not.toHaveAttribute('data-approach-settled','');
      await expect(vanguard.locator('canvas')).toHaveCount(0);
      await expect.poll(() => page.locator('.flight__stars').evaluate(c => (c as HTMLCanvasElement).width*(c as HTMLCanvasElement).height)).toBeLessThanOrEqual(1060000);
      await expect(page.locator('.flight__sunrise')).toBeHidden();
    }
    await scrollFlight(page,.24);
    await expect(page.locator('.flight')).toHaveAttribute('data-approach-settled','');
    await expect(vanguard).toHaveAttribute('data-renderer','ready',{timeout:15_000});
    await expect(vanguard.locator('canvas[data-model="vanguard"]')).toHaveCount(1);
    await expect(lancer).toHaveCount(0);
    expect(await gpu.count()).toBeLessThanOrEqual(2);
    if (i === 0) {
      // After its first mount, a reversal inside this flight must keep the
      // existing canvas; otherwise each brush of .20 recompiles the shaders.
      const warm = await vanguard.locator('canvas').elementHandle();
      for (const fraction of [.19, .22, .175, .24]) {
        await scrollFlight(page,fraction);
        await expect.poll(() => page.locator('.flight').evaluate(el => el.hasAttribute('data-approach-settled'))).toBe(fraction >= .20);
        expect(await warm!.evaluate(el => el === document.querySelector('[data-riven-vanguard] canvas'))).toBe(true);
      }
      await warm!.dispose();
    }
    await expect.poll(() => gateBytes(page)).toBe(0);
    await scrollFlight(page,.65);
    await expect(page.locator('.flight')).toHaveAttribute('data-phase','home');
    await expect(site).toHaveAttribute('aria-busy','false');
    await expect(page).toHaveURL(/#trendyol$/);
  }
  // Deferring it must not replace the actual contact ship with its poster.
  await page.locator('#contact').evaluate(el => el.scrollIntoView({behavior:'instant',block:'start'}));
  await expect(page.locator('#contact .thread-sculpture')).toHaveAttribute('data-renderer','ready',{timeout:15_000});
  await expect(lancer).toBeInViewport();
  await expect(vanguard.locator('canvas')).toHaveCount(0);
  await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
  await expect(page.locator('[data-framing="intro"]')).toHaveAttribute('data-renderer','ready',{timeout:15_000});
  await expect(vanguard.locator('canvas')).toHaveCount(0);
  await expect(lancer).toHaveCount(0);
  expect(errors).toEqual([]);
});
