import { expect, test, type Page } from '@playwright/test';

async function scrubGate(page: Page, p: number) {
  await page.locator('#blaster-passage').evaluate((el, progress) => {
    const r = el.getBoundingClientRect();
    const stage = el.querySelector('.riven-passage__stage')!.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + r.top + progress * (r.height-stage.height), behavior:'instant' });
  }, p);
  await expect.poll(() => page.locator('#blaster-passage').getAttribute('data-riven-progress').then(Number)).toBeCloseTo(p, 2);
}

test('the old gallery renderer parks after the orbital gate covers it and returns on reverse', async ({page}) => {
  await page.goto('/#trendyol');
  await expect(page.locator('.site')).toHaveAttribute('aria-busy','false',{timeout:45000});
  const middle=page.locator('.continuity-canvas canvas');
  await expect(page.locator('.continuous-story')).toHaveAttribute('data-renderer','ready');
  await expect(middle).not.toHaveAttribute('data-riven-parked','');
  for(let i=0;i<2;i++) {
    await scrubGate(page,.35);
    await expect(middle).toHaveAttribute('data-riven-parked','');
    await expect.poll(()=>middle.evaluate(c => (c as HTMLCanvasElement).width*(c as HTMLCanvasElement).height)).toBeLessThanOrEqual(4);
    await scrubGate(page,.16);
    await expect(middle).not.toHaveAttribute('data-riven-parked','');
    await page.locator('#trendyol').evaluate(e=>scrollTo({top:scrollY+e.getBoundingClientRect().top,behavior:'instant'}));
    await expect.poll(()=>middle.evaluate(c => (c as HTMLCanvasElement).width*(c as HTMLCanvasElement).height)).toBeGreaterThan(10000);
    await expect(page.locator('.site')).toHaveAttribute('aria-busy','false');
  }
});
