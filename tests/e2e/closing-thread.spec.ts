import { expect, test, type Locator, type Page } from '@playwright/test';
import sharp from 'sharp';

test.use({ isMobile: true, hasTouch: true, reducedMotion: 'reduce', viewport: { width: 375, height: 844 } });

async function lancerBounds(page: Page, canvas: Locator) {
  const bounds = (await canvas.boundingBox())!;
  const viewport = page.viewportSize()!;
  const left = Math.max(0, bounds.x), top = Math.max(0, bounds.y);
  const right = Math.min(viewport.width, bounds.x + bounds.width);
  const bottom = Math.min(viewport.height, bounds.y + bounds.height);
  expect(right - left, 'the entire canvas width is visible').toBeGreaterThan(bounds.width - 1);
  expect(bottom - top, 'the canvas has a visible stage').toBeGreaterThan(0);
  const clip = { x: left, y: top, width: right - left, height: bottom - top };
  const capture = () => page.screenshot({ animations: 'disabled', scale: 'css', clip });
  // Under reduced motion the final pose is stationary. Removing only the WebGL
  // canvas from the second screenshot subtracts its horizon, type and orbit print;
  // a blank renderer over a convincing static poster must not pass this test.
  const visible = await capture();
  const oldVisibility = await canvas.evaluate(el => {
    const node = el as HTMLElement;
    const before = node.style.visibility;
    node.style.visibility = 'hidden';
    return before;
  });
  let backdrop: Buffer;
  try {
    backdrop = await capture();
  } finally {
    await canvas.evaluate((el, previous) => { (el as HTMLElement).style.visibility = previous; }, oldVisibility);
  }
  const readRGB = (image: Buffer) => sharp(image).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const [front, back] = await Promise.all([readRGB(visible), readRGB(backdrop)]);
  let minX = front.info.width, maxX = -1, pixels = 0, warmPixels = 0;
  for (let i = 0; i < front.data.length; i += front.info.channels) {
    const dr = Math.abs(front.data[i]! - back.data[i]!);
    const dg = Math.abs(front.data[i + 1]! - back.data[i + 1]!);
    const db = Math.abs(front.data[i + 2]! - back.data[i + 2]!);
    if (Math.max(dr, dg, db) < 18) continue;
    const x = (i / front.info.channels) % front.info.width;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); pixels++;
    if (front.data[i]! > front.data[i + 2]! + 10) warmPixels++;
  }
  return {pixels, warmPixels, left: minX, right: maxX, width: front.info.width, center: (minX + maxX) / (2 * front.info.width)};
}

test('farewell Lancer stays centered on phones and after a short landscape resize', async ({ page }) => {
  test.setTimeout(105_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#contact');
  await expect(page.locator('.site-loader')).toHaveCount(0, { timeout: 30_000 });
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  const sculpture = page.locator('#contact .thread-sculpture');
  const canvas = sculpture.locator('canvas');
  await expect(sculpture).toHaveAttribute('data-renderer', 'ready', { timeout: 30_000 });

  // Check each responsive composition and a return to portrait after rotation.
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 375, height: 844 },
    { width: 390, height: 844 },
    { width: 430, height: 932 },
    { width: 667, height: 320 },
    { width: 844, height: 390 },
    { width: 1280, height: 720 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.evaluate(async () => {
      // Let viewport restoration finish before selecting the same footer pose.
      for (let frame = 0; frame < 3; frame += 1) {
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      }
      const footer = document.getElementById('contact')!;
      window.scrollTo({ top: footer.getBoundingClientRect().top + scrollY, behavior: 'instant' });
    });
    await expect.poll(() => page.locator('#contact').evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(1);
    await expect(canvas).toHaveAttribute('data-phase', 'riven-departure');
    await expect(canvas).toHaveAttribute('data-model', 'lancer');
    await expect.poll(() => page.locator('#contact').evaluate(el => Math.abs(el.offsetHeight - innerHeight))).toBeLessThan(2);
    for (const action of await page.locator('#contact a, #contact button').all()) {
      await expect(action).toBeInViewport({ ratio: .99 });
    }
    await expect.poll(() => canvas.evaluate(element => {
      const rendered = element as HTMLCanvasElement;
      return Math.abs(rendered.width / rendered.height - rendered.clientWidth / rendered.clientHeight);
    })).toBeLessThan(.01);
    const vessel = await lancerBounds(page, canvas);
    expect(vessel.pixels, `visible Lancer at ${viewport.width}px`).toBeGreaterThan(300);
    expect(vessel.warmPixels, `warm-lit panels in the Lancer render at ${viewport.width}px`).toBeGreaterThan(8);
    expect(vessel.right - vessel.left, `Lancer, rather than a star, at ${viewport.width}px`).toBeGreaterThan(vessel.width * .15);
    expect(Math.abs(vessel.center - .5), `Lancer center at ${viewport.width}x${viewport.height}`).toBeLessThan(.1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  }
  await expect(page.getByRole('link', { name: 'Email Kamil Kerimov' })).toHaveAttribute('href', 'mailto:hello@kamilkerimov.com');
  expect(errors).toEqual([]);
});

test('the live Lancer exhaust advances only while in view and stands still for reduced motion', async ({page}) => {
  test.setTimeout(85_000);
  type ProbeWindow = Window & {lancerTimes: number[]};
  await page.addInitScript(() => {
    const w = window as ProbeWindow;
    w.lancerTimes = [];
    const flame = new WeakSet<WebGLUniformLocation>();
    const proto = WebGL2RenderingContext.prototype;
    const locate = proto.getUniformLocation;
    const update = proto.uniform1f;
    // Tie the sample to the actual shader program used by the visible Lancer
    // canvas: ambient lighting, hull sway and CSS cannot make this pass.
    proto.getUniformLocation = function (program, name) {
      const location = locate.call(this, program, name);
      if (location && name === 'time' && this.canvas instanceof HTMLCanvasElement && this.canvas.dataset.model === 'lancer'
        && this.getAttachedShaders(program)?.some(shader => this.getShaderSource(shader)?.includes('varying vec2 plume'))) flame.add(location);
      return location;
    };
    proto.uniform1f = function (location, x) {
      if (location && flame.has(location)) w.lancerTimes.push(x);
      return update.call(this, location, x);
    };
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#contact');
  await expect(page.locator('.site-loader')).toHaveCount(0, {timeout: 30_000});
  const canvas = page.locator('#contact canvas[data-model="lancer"]');
  await expect(canvas).toBeInViewport();
  await expect.poll(() => page.evaluate(() => (window as ProbeWindow).lancerTimes.length)).toBeGreaterThan(4);
  const live = await page.evaluate(() => (window as ProbeWindow).lancerTimes);
  expect(live.at(-1)! - live[0]!).toBeGreaterThan(.025);

  // Change the system preference in place: desktop and iOS can toggle this
  // while Contact is open. Never replace the existing ship with the poster.
  const originalCanvas = (await canvas.elementHandle())!;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.evaluate(() => (window as ProbeWindow).lancerTimes.at(-1))).toBe(0);
  expect(await originalCanvas.evaluate(el => el === document.querySelector('#contact canvas[data-model="lancer"]'))).toBe(true);
  await expect(page.locator('#contact .thread-sculpture')).toHaveAttribute('data-renderer', 'ready');
  await expect(page.locator('#contact .lancer-poster')).toBeHidden();
  const reducedSamples = await page.evaluate(() => (window as ProbeWindow).lancerTimes.length);
  await page.waitForTimeout(250);
  expect(await page.evaluate(() => (window as ProbeWindow).lancerTimes.length)).toBe(reducedSamples);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(() => page.evaluate(() => (window as ProbeWindow).lancerTimes.at(-1))).toBeGreaterThan(.025);
  expect(await originalCanvas.evaluate(el => el === document.querySelector('#contact canvas[data-model="lancer"]'))).toBe(true);

  await page.evaluate(() => scrollTo({top: 0, behavior: 'instant'}));
  await expect(canvas).not.toBeInViewport();
  await page.waitForTimeout(200);
  const settled = await page.evaluate(() => (window as ProbeWindow).lancerTimes.length);
  await page.waitForTimeout(450);
  expect(await page.evaluate(() => (window as ProbeWindow).lancerTimes.length)).toBe(settled);

  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.reload();
  await expect(page.locator('.site-loader')).toHaveCount(0, {timeout: 30_000});
  await expect(canvas).toBeInViewport();
  await expect.poll(() => page.evaluate(() => (window as ProbeWindow).lancerTimes.length)).toBeGreaterThan(0);
  await page.waitForTimeout(450);
  expect(await page.evaluate(() => (window as ProbeWindow).lancerTimes.every(time => time === 0))).toBe(true);
});

test('the non-WebGL Lancer has a visible exhaust animation and respects reduced motion', async ({page}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (/webgl/i.test(type)) return null;
      return original.apply(this, [type, ...args] as Parameters<typeof original>);
    } as typeof original;
  });
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/#contact');
  await expect(page.locator('.site-loader')).toHaveCount(0, {timeout: 30_000});
  const fallback = page.locator('#contact .thread-sculpture[data-renderer="fallback"] .lancer-poster');
  await expect(fallback).toHaveAttribute('data-live', '');
  await expect(fallback).toHaveAttribute('data-in-view', 'true');
  await expect(fallback.locator('img')).toBeVisible();
  const core = fallback.locator('.lancer-poster__core');
  await expect(core).toHaveCSS('animation-play-state', 'running');
  await expect.poll(() => core.evaluate(el => el.getAnimations().length)).toBeGreaterThan(0);
  const frame = await core.evaluate(el => Number(el.getAnimations()[0]?.currentTime ?? 0));
  await expect.poll(() => core.evaluate(el => Number(el.getAnimations()[0]?.currentTime ?? 0))).toBeGreaterThan(frame + 30);
  await page.emulateMedia({reducedMotion: 'reduce'});
  await expect(fallback.locator('svg')).toHaveCount(0);
  await expect(fallback.locator('img')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(core).toHaveCSS('animation-play-state', 'running');
});
