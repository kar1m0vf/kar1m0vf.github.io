import { expect, test } from '@playwright/test';

test('gallery retains pixel density and the demo bridges the reversible camera reset', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/#work');
  await expect(page.locator('.site[aria-busy=false]')).toBeVisible({ timeout: 20_000 });
  const canvas = page.locator('.continuity-canvas canvas');
  await expect(canvas).toHaveAttribute('data-phase', 'gallery');
  const survey = () => canvas.evaluate(el => {
    const c = el as HTMLCanvasElement;
    const { width, left, right } = c.getBoundingClientRect();
    const stage = document.querySelector('.work-index__stage')!.getBoundingClientRect();
    return {
      full: Math.abs(width - innerWidth) < 2,
      coversStage: left <= stage.left && right >= stage.right,
      crisp: Math.abs(c.width - width * Math.min(devicePixelRatio, 1.6)) < 2,
    };
  });
  const gallery = { full: false, coversStage: true, crisp: true };
  await expect.poll(survey).toEqual(gallery);
  const jump = (progress: number) => page.evaluate(p => {
    const section = document.getElementById(p < 0 ? 'work' : 'connections')!;
    const top = section.getBoundingClientRect().top + scrollY;
    scrollTo(0, top + Math.max(0, p) * (section.offsetHeight - innerHeight));
    dispatchEvent(new Event('portfolio:scene-jump'));
  }, progress);
  await jump(.77);
  await expect(canvas).toHaveAttribute('data-phase', 'clearing');
  await expect(canvas).toHaveCSS('opacity', '0');
  const demo = page.locator('#raceflow');
  await expect(demo).toBeInViewport();
  await expect.poll(() => demo.evaluate(el => Number(getComputedStyle(el).opacity))).toBeGreaterThan(.5);
  await jump(.43);
  await expect(canvas).toHaveAttribute('data-phase', 'through');
  await expect(canvas).toHaveCSS('opacity', '1');
  // A full-size SwiftShader frame can delay the canvas read on CI.
  await expect.poll(survey, { timeout: 15_000 }).toMatchObject({ full: true, crisp: true });
  await jump(-1);
  await expect(canvas).toHaveAttribute('data-phase', 'gallery');
  await expect.poll(survey).toEqual(gallery);
});

test('spiral follows the intro before pinning, even if the hidden lab already intersects', async ({ page }) => {
  await page.goto('/#connections');
  await expect(page.locator('.site-loader')).toHaveCount(0, { timeout: 20_000 });
  const canvas = page.locator('.continuity-canvas canvas');
  await expect(canvas).toHaveAttribute('data-phase', 'connections');

  // Reproduce 200svh < 200dvh on mobile browsers with collapsed controls.
  // The next lab intersects before the sticky intro reaches the viewport top.
  await page.evaluate(() => {
    const section = document.getElementById('connections')!;
    section.style.height = '175dvh';
    scrollTo({ top: section.getBoundingClientRect().top + scrollY - innerHeight * .15, behavior: 'instant' });
    dispatchEvent(new Event('portfolio:scene-jump'));
  });
  await expect(page.locator('#raceflow')).toBeInViewport();
  await expect(page.locator('#raceflow')).toHaveCSS('opacity', '0');
  await expect.poll(() => canvas.evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThan(30);
  await expect(canvas).toHaveAttribute('data-phase', 'connections');
  await expect(canvas).toHaveCSS('opacity', '1');

  // One synchronous task: the last frame must track the heading through
  // both sticky boundaries without a WebGL draw, forwards and backwards.
  const offsets = await canvas.evaluate(el => {
    const sticky = document.querySelector('.thread-passage__sticky')!;
    const section = document.getElementById('connections')!.getBoundingClientRect();
    const start = scrollY + section.top;
    const travel = section.height - sticky.getBoundingClientRect().height;
    return [-80, 80, travel / 2, travel + 80, travel / 2, -80].map(delta => {
      scrollTo({ top: start + delta, behavior: 'instant' });
      return el.getBoundingClientRect().top - sticky.getBoundingClientRect().top;
    });
  });
  for (const offset of offsets) expect(Math.abs(offset)).toBeLessThan(1);
  await expect(canvas).toHaveCSS('opacity', '1');
});

test('context loss mid-flight restores the passage text and skip link', async ({ page }) => {
  await page.goto('/#connections');
  await expect(page.locator('.site-loader')).toHaveCount(0, { timeout: 20_000 });
  const canvas = page.locator('.continuity-canvas canvas');
  await page.evaluate(() => {
    const el = document.getElementById('connections')!;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * .72, behavior: 'instant' });
    dispatchEvent(new Event('portfolio:scene-jump'));
  });
  await expect(canvas).toHaveAttribute('data-phase', 'clearing');
  await expect(page.locator('.thread-passage__skip')).toHaveCSS('visibility', 'hidden');
  await canvas.evaluate(el => el.dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
  await expect(page.locator('.continuous-story')).toHaveAttribute('data-renderer', 'fallback');
  await expect(page.locator('.thread-passage__copy')).toHaveCSS('opacity', '1');
  await expect(page.locator('.thread-passage__skip')).toHaveCSS('opacity', '1');
  await expect(page.locator('.thread-passage__skip')).toBeVisible();
  await expect(page.locator('#raceflow')).toHaveCSS('opacity', '1');
});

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

test('the last project frame scrolls with its slot before the next draw, but the tunnel stays pinned', async ({ page }) => {
  await page.goto('/#work');
  await expect(page.locator('.site[aria-busy=false]')).toBeVisible({ timeout: 20_000 });
  const canvas = page.locator('.continuity-canvas canvas');
  await expect(canvas).toHaveCount(1);
  const original = await canvas.elementHandle();

  for (const section of ['work', 'connections', 'raceflow', 'abb', 'shadowops', 'nar', 'trendyol', 'blaster']) {
    const tunnel = section === 'connections';
    const phase = tunnel ? 'through' : section === 'work' ? 'gallery' : section === 'blaster' ? 'riven-vanguard' : section;
    await page.evaluate(id => {
      const target = document.getElementById(id)!;
      const inset = id === 'connections' ? (target.offsetHeight - innerHeight) * .43 : 2;
      scrollTo({ top: target.getBoundingClientRect().top + scrollY + inset, behavior: 'instant' });
      dispatchEvent(new Event('portfolio:scene-jump'));
    }, section);
    // Vanguard is attached to its own hero figure, not the fixed exhibit renderer.
    const activeCanvas = section === 'blaster' ? page.locator('#blaster .riven-hero-ship canvas') : canvas;
    await expect(activeCanvas).toHaveAttribute('data-phase', phase);
    await expect(activeCanvas).toHaveCSS('opacity', '1');
    const handle = section === 'blaster' ? await activeCanvas.elementHandle() : original;

    // Scroll and sample synchronously in the same task, before JS or WebGL
    // gets a chance to move any geometry to compensate for the scroll.
    const delta = await handle!.evaluate((el, id) => {
      const slot = document.querySelector(id === 'work' ? '.work-index__stage'
        : id === 'connections' ? '#connections' : id === 'blaster' ? '[data-riven-ship="hero"]' : '#' + id + ' .lab__object')!;
      const start = el.getBoundingClientRect().top;
      const anchor = slot.getBoundingClientRect().top;
      scrollBy({ top: 160, behavior: 'instant' });
      return { canvas: el.getBoundingClientRect().top - start, slot: slot.getBoundingClientRect().top - anchor };
    }, section);
    expect(delta.slot, section).toBeCloseTo(-160, 0);
    expect(delta.canvas, section).toBeCloseTo(tunnel ? 0 : delta.slot, 1);
  }
});

test('the tunnel light lands on the live RaceFlow origin in both directions', async ({ page }) => {
  await page.goto('/#connections');
  await expect(page.locator('.site-loader')).toHaveCount(0, { timeout: 20_000 });
  const demo = page.locator('#raceflow');
  const jump = (p: number) => page.evaluate(progress => {
    const section = document.getElementById('connections')!;
    const start = scrollY + section.getBoundingClientRect().top;
    scrollTo({ top: start + progress * (section.offsetHeight - innerHeight), behavior: 'instant' });
    dispatchEvent(new Event('portfolio:scene-jump'));
  }, p);
  const position = () => demo.evaluate(el => {
    const exit = el.querySelector('.race-demo__exit')!.getBoundingClientRect();
    const view = el.querySelector('.race-demo__view')!.getBoundingClientRect();
    const x = exit.left + exit.width / 2;
    const y = exit.top + exit.height / 2;
    return {
      centered: Math.hypot(x - innerWidth / 2, y - innerHeight / 2) < 1,
      landed: Math.hypot(x - (view.left + view.width * 346 / 560), y - (view.top + view.height * 149 / 224)) < 1,
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  });
  await jump(.65);
  await expect.poll(position).toEqual({ centered: true, landed: false, overflow: false });
  await jump(.77);
  await expect(demo.locator('.race-demo__lens')).toBeVisible();
  await expect.poll(position).toEqual({ centered: false, landed: false, overflow: false });
  await jump(.88);
  await expect.poll(position).toEqual({ centered: false, landed: true, overflow: false });
  await jump(1.01);
  await expect(demo).not.toHaveAttribute('data-landing');
  const signs = demo.getByRole('radio', { name: 'Fixed signs' });
  await signs.check();
  await expect(demo).toContainText('2.45');
  await jump(.65);
  await expect.poll(position).toEqual({ centered: true, landed: false, overflow: false });
  await jump(1.01);
  await expect(demo).not.toHaveAttribute('data-landing');
  await expect(signs).toBeChecked();
  await expect(demo.locator('.race-demo__lens')).toBeHidden();
  await expect(demo).toHaveCSS('pointer-events', 'auto');
});
