import { expect, test, type Locator, type Page } from '@playwright/test';
import { selectedWork, workPath } from '../../src/data/work';

const ready = async (page: Page, hash: string) => {
  await page.goto(`/${hash}`);
  await expect(page.locator('.site-loader')).toHaveCount(0, { timeout: 30_000 });
};

test('selected K Control ink remains attached to the animated wave across the row', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 390, height: 740 });
  await ready(page, '#nar');
  await page.getByRole('button', { name: 'Open K Control', exact: true }).click();
  const dialog = page.locator('#k-control-dialog');
  const spine = dialog.locator('.k-control__spine');
  const wave = spine.locator('.k-control__wave');
  await expect(spine).toHaveAttribute('data-ready', 'true');
  await dialog.evaluate(async el => { await Promise.all(el.getAnimations().map(animation => animation.finished)); });
  const geometry = () => spine.evaluate(element => {
    const svg = element as SVGSVGElement;
    const wave = svg.querySelector<SVGPathElement>('.k-control__wave')!;
    const selection = svg.querySelector<SVGPathElement>('.k-control__selection')!;
    const edge = svg.querySelector<SVGPathElement>('.k-control__selection-edge')!;
    const row = svg.parentElement!.querySelector<HTMLElement>('[aria-current="location"]')!;
    const pointAtY = (y: number) => {
      let low = 0, high = wave.getTotalLength();
      for (let i = 0; i < 35; i++) {
        const middle = (low + high) / 2;
        if (wave.getPointAtLength(middle).y < y) low = middle;
        else high = middle;
      }
      return wave.getPointAtLength((low + high) / 2);
    };
    const contacts = [.05, .25, .5, .75, .95].map(fraction => {
      const point = pointAtY(row.offsetTop + row.offsetHeight * fraction);
      return { left: selection.isPointInFill({ x: point.x - .6, y: point.y }), right: selection.isPointInFill({ x: point.x + .6, y: point.y }) };
    });
    const end = pointAtY(row.offsetTop + row.offsetHeight), underline = edge.getPointAtLength(0);
    const box = selection.getBBox();
    const screen = svg.getBoundingClientRect(), body = svg.closest('.k-control__body')!.getBoundingClientRect();
    return { contacts, underlineGap: Math.hypot(end.x - underline.x, end.y - underline.y), rightGap: Math.abs(screen.left + box.x + box.width - body.right) };
  });
  for (const width of [390, 320, 1024]) {
    await page.setViewportSize({ width, height: 740 });
    for (let frame = 0; frame < 3; frame++) {
      const previous = await wave.getAttribute('d');
      await expect.poll(() => wave.getAttribute('d')).not.toBe(previous);
      const result = await geometry();
      expect(result.contacts.every(contact => !contact.left && contact.right)).toBe(true);
      expect(result.underlineGap).toBeLessThan(.1);
      expect(result.rightGap).toBeLessThan(1);
    }
  }
  await page.keyboard.press('Escape');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Open K Control', exact: true }).click();
  await expect(spine).toHaveAttribute('data-ready', 'true');
  const result = await geometry();
  expect(result.contacts.every(contact => !contact.left && contact.right)).toBe(true);
  await page.keyboard.press('Escape');
});

const expectHorizontalProcessFits = async (process: Locator) => {
  const geometry = await process.evaluate((list) => {
    const bounds = list.getBoundingClientRect();
    const rows = Array.from(list.children).map((child) => {
      const numberRange = document.createRange();
      numberRange.selectNodeContents(child.querySelector('.project-process__number')!);
      const number = numberRange.getBoundingClientRect();
      const label = child.querySelector('strong')!.getBoundingClientRect();
      const connector = child.querySelector('.project-process__connector')?.getBoundingClientRect();
      const arrow = child.querySelector('.project-process__arrow')?.getBoundingClientRect();
      const item = child.getBoundingClientRect();
      return {
        number: { left: number.left, right: number.right, top: number.top, bottom: number.bottom },
        label: { left: label.left, right: label.right, top: label.top, bottom: label.bottom },
        connector: connector ? { left: connector.left, right: connector.right, y: connector.y } : null,
        arrow: arrow ? { left: arrow.left, right: arrow.right, y: arrow.y, height: arrow.height } : null,
        item: { left: item.left, right: item.right },
      };
    });
    const body = list.closest('.project-build__body')!;
    return { left: bounds.left, right: bounds.right, overflow: body.scrollWidth - body.clientWidth, rows };
  });
  expect(geometry.overflow).toBeLessThanOrEqual(1);
  for (const [index, row] of geometry.rows.entries()) {
    expect(row.item.left).toBeGreaterThanOrEqual(geometry.left - 1);
    expect(row.item.right).toBeLessThanOrEqual(geometry.right + 1);
    expect(row.label.top - row.number.bottom).toBeGreaterThanOrEqual(4);
    expect(row.label.right).toBeLessThanOrEqual(row.item.right + 1);
    const next = geometry.rows[index + 1];
    if (!next) continue;
    expect(row.connector).not.toBeNull();
    expect(row.arrow).not.toBeNull();
    expect(row.connector!.left).toBeGreaterThan(row.number.right + 1);
    expect(row.arrow!.right).toBeLessThan(next.number.left - 1);
    expect(Math.abs(row.connector!.y - (row.number.top + row.number.bottom) / 2)).toBeLessThan(2);
    expect(Math.abs(row.arrow!.y + row.arrow!.height / 2 - row.connector!.y)).toBeLessThan(2);
  }
};

test('project process runs once, survives resizing and restarts only when reopened', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await ready(page, '#blaster');
  const opener = page.locator('#blaster .project-build-trigger');
  const dialog = page.locator('#blaster-build-details');
  await opener.click();
  const process = dialog.getByRole('list', { name: 'Blaster loop', exact: true });
  await expect(process).toHaveAttribute('data-active-step', '01');
  await expect(process).toHaveAttribute('data-motion', 'running');
  await expect(process.locator('li[data-state="active"]')).toHaveCount(1);
  const connector = process.locator('li').first().locator('.project-process__fill');
  const animationTime = () => connector.evaluate(el => Number(el.getAnimations().find(animation => (animation as CSSAnimation).animationName === 'project-process-travel')?.currentTime ?? 0));
  await expect.poll(animationTime).toBeGreaterThan(250);
  const beforeResize = await animationTime();
  await page.setViewportSize({ width: 1024, height: 740 });
  expect(await animationTime()).toBeGreaterThanOrEqual(beforeResize - 25);
  await page.setViewportSize({ width: 320, height: 740 });
  for (const step of ['02', '03', '04', '05']) {
    await expect(process).toHaveAttribute('data-active-step', step);
    await expect(process.locator('li[data-state="complete"]')).toHaveCount(Number(step) - 1);
  }
  await expect(process).toHaveAttribute('data-motion', 'complete');
  await expect(process.locator('li[data-state="complete"]')).toHaveCount(5);
  // Stay past the old loop delay: a completed process must not return to 01.
  await page.waitForTimeout(3000);
  await expect(process).toHaveAttribute('data-active-step', '05');
  await expect(process).toHaveAttribute('data-motion', 'complete');
  const body = dialog.locator('.project-build__body');
  await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await body.evaluate(el => { el.scrollTop = 0; });
  await expect(process).toHaveAttribute('data-motion', 'complete');
  await expectHorizontalProcessFits(process);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectHorizontalProcessFits(process);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await expect(process).toHaveAttribute('data-active-step', '01');
  await expect(process.locator('li[data-state="active"] > strong')).toHaveText('Choose');
});

test('reduced-motion process presents all stages without an animated handoff', async ({ page }) => {
  test.setTimeout(45_000);
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page, '#nar');
  await page.locator('#nar .project-build-trigger').click();
  const process = page.locator('#nar-build-details .project-process');
  await expect(process).toHaveAttribute('data-active-step', 'all');
  await expect(process).toHaveAttribute('data-motion', 'static');
  await expect(process.locator('li[data-state="complete"]')).toHaveCount(5);
  await expect(process.locator('li[data-state="active"]')).toHaveCount(0);
  expect(await process.locator('.project-process__fill').evaluateAll((fills) => fills.every((fill) => getComputedStyle(fill).animationName === 'none'))).toBe(true);
  await expectHorizontalProcessFits(process);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(process).toHaveAttribute('data-motion', /^(static|complete)$/);
  await expect(process.locator('li[data-state="complete"]')).toHaveCount(5);
  await expect(process.locator('li[data-state="active"]')).toHaveCount(0);
  expect(await process.evaluate(el => el.getAnimations({ subtree: true }).filter(animation => animation.playState === 'running').length)).toBe(0);
});

const exerciseScrollbar = async ({ page, dialog, viewport, scrollbarName, headerSelector, closeName, opener }: {
  page: Page;
  dialog: Locator;
  viewport: Locator;
  scrollbarName: string;
  headerSelector: string;
  closeName: string;
  opener: Locator;
}) => {
  const scrollbar = dialog.getByRole('scrollbar', { name: scrollbarName, exact: true });
  const rail = dialog.locator('.overlay-scroll-area__rail');
  const header = dialog.locator(headerSelector);
  const close = dialog.getByRole('button', { name: closeName, exact: true });
  await expect(scrollbar).toBeVisible();
  const cue = dialog.locator('.overlay-scroll-area__cue');
  await expect(cue).toHaveAttribute('data-more', '');
  await expect(cue).toHaveCSS('pointer-events', 'none');
  // Wait only for the overlay's entrance, not the process's repeating animations.
  await dialog.evaluate(async (element) => {
    await Promise.all(element.getAnimations({ subtree: true })
      .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().iterations))
      .filter((animation) => /(?:enter|backdrop-in)$/.test((animation as CSSAnimation).animationName ?? ''))
      .map((animation) => animation.finished));
  });
  const initialHeader = (await header.boundingBox())!;
  const initialClose = (await close.boundingBox())!;
  expect(initialHeader).not.toBeNull();
  expect(initialClose).not.toBeNull();
  expect((await scrollbar.boundingBox())!.width).toBeGreaterThanOrEqual(24);
  expect(await viewport.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeGreaterThan(0);

  await scrollbar.focus();
  await scrollbar.press('End');
  await expect(scrollbar).toHaveAttribute('aria-valuenow', '100');
  await expect(cue).not.toHaveAttribute('data-more', '');
  await expect.poll(() => viewport.evaluate((element) => Math.abs(element.scrollTop - (element.scrollHeight - element.clientHeight)))).toBeLessThanOrEqual(2);
  await scrollbar.press('Home');
  await expect(scrollbar).toHaveAttribute('aria-valuenow', '0');
  await expect(cue).toHaveAttribute('data-more', '');
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBeLessThanOrEqual(1);

  const thumbBounds = (await scrollbar.boundingBox())!;
  const railBounds = (await rail.boundingBox())!;
  const dragX = thumbBounds.x + thumbBounds.width - 2;
  const dragY = thumbBounds.y + thumbBounds.height / 2;
  await page.mouse.move(dragX, dragY);
  await page.mouse.down();
  await page.mouse.move(dragX, dragY + (railBounds.height - thumbBounds.height) * .6, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => Number(await scrollbar.getAttribute('aria-valuenow'))).toBeGreaterThan(40);
  await expect.poll(async () => Number(await scrollbar.getAttribute('aria-valuenow'))).toBeLessThan(80);
  await expect(scrollbar).toBeFocused();

  await scrollbar.press('Home');
  await expect(scrollbar).toHaveAttribute('aria-valuenow', '0');
  await viewport.hover();
  await page.mouse.wheel(0, 180);
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBeGreaterThan(10);
  await expect.poll(async () => {
    const progress = await viewport.evaluate((element) => element.scrollTop / (element.scrollHeight - element.clientHeight) * 100);
    return Math.abs(Number(await scrollbar.getAttribute('aria-valuenow')) - progress);
  }).toBeLessThanOrEqual(1);

  await viewport.focus();
  await viewport.press('End');
  await expect(scrollbar).toHaveAttribute('aria-valuenow', '100');
  await viewport.press('Home');
  await expect(scrollbar).toHaveAttribute('aria-valuenow', '0');
  const currentHeader = (await header.boundingBox())!;
  const currentClose = (await close.boundingBox())!;
  expect(Math.abs(currentHeader.y - initialHeader.y)).toBeLessThan(1);
  expect(Math.abs(currentClose.y - initialClose.y)).toBeLessThan(1);
  await expect(close).toBeInViewport();
  expect(await viewport.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(false);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
};

test('K Control scrolls without a custom or native scrollbar', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 360, height: 640 });
  await ready(page, '#nar');
  const opener = page.getByRole('button', { name: 'Open K Control', exact: true });
  const dialog = page.getByRole('dialog', { name: 'K Control', exact: true });
  await opener.click();
  const viewport = dialog.locator('.k-control__body');
  const header = dialog.locator('.k-control__header');
  await expect(dialog.getByRole('scrollbar')).toHaveCount(0);
  await expect(dialog.locator('.overlay-scroll-area__rail')).toHaveCount(0);
  const cue = dialog.locator('.overlay-scroll-area__cue');
  await expect(cue).toHaveAttribute('data-more', '');
  await expect(cue).toContainText('More below');
  await expect(cue).toHaveAttribute('aria-hidden', 'true');
  await expect(cue).toHaveCSS('transition-property', 'opacity');
  await expect(viewport).toHaveCSS('scrollbar-width', 'none');
  await expect.poll(() => viewport.evaluate(el => el.scrollHeight - el.clientHeight)).toBeGreaterThan(0);
  await dialog.evaluate(async el => { await Promise.all(el.getAnimations().map(animation => animation.finished)); });
  const headerTop = await header.evaluate(el => el.getBoundingClientRect().top);
  await viewport.hover();
  await page.mouse.wheel(0, 180);
  await expect.poll(() => viewport.evaluate(el => el.scrollTop)).toBeGreaterThan(10);
  await viewport.focus();
  await viewport.press('End');
  await expect.poll(() => viewport.evaluate(el => Math.abs(el.scrollTop - (el.scrollHeight - el.clientHeight)))).toBeLessThanOrEqual(2);
  await expect(cue).not.toHaveAttribute('data-more', '');
  await expect(dialog.getByRole('link', { name: 'LinkedIn' })).toBeInViewport();
  expect(Math.abs(await header.evaluate(el => el.getBoundingClientRect().top) - headerTop)).toBeLessThan(1);
  await viewport.press('Home');
  await expect.poll(() => viewport.evaluate(el => el.scrollTop)).toBeLessThanOrEqual(1);
  await expect(cue).toHaveAttribute('data-more', '');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test('project custom rail stays synchronized without moving its header', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 360, height: 640 });
  await ready(page, '#blaster');
  const opener = page.locator('#blaster .project-build-trigger');
  const dialog = page.locator('#blaster-build-details');
  await opener.click();
  await exerciseScrollbar({
    page, dialog, opener,
    viewport: dialog.locator('.project-build__body'),
    scrollbarName: 'Scroll Blaster story',
    headerSelector: '.project-build__header',
    closeName: 'Close project details',
  });
});

test('each demo explains one decision, suggests a local action and hides the unused rail', async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await ready(page, '#raceflow');
  const actions = {
    raceflow: 'Fixed signs', abb: 'Edit period', shadowops: 'Check record',
    nar: 'Start over', trendyol: 'Quiet hours', blaster: 'Play 15 seconds',
  };
  for (const work of selectedWork) {
    const { scene } = work;
    const opener = page.locator(`#${scene} .project-build-trigger`);
    await opener.click();
    const dialog = page.locator(`#${scene}-build-details`);
    await expect(dialog.locator('.project-process li')).toHaveCount(5);
    await expect(dialog.locator('.project-build__decision')).toHaveText(/\S/);
    await expect(dialog.getByRole('heading', { name: 'Try it here', exact: true })).toBeVisible();
    await expect(dialog.locator('.project-build__copy').last()).toContainText(actions[scene]);
    await expect(dialog.getByRole('link', { name: 'Case study', exact: true })).toHaveAttribute('href', workPath(work));
    const body = dialog.locator('.project-build__body');
    await expect.poll(() => body.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
    await expect(dialog.locator('.overlay-scroll-area__rail')).toBeHidden();
    await expect(dialog.locator('.overlay-scroll-area__cue')).not.toHaveAttribute('data-more', '');
    await expect(dialog.getByRole('scrollbar')).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Back to project' }).click();
    await expect(opener).toBeFocused();
  }
});

test('custom track pages, repeats while held and stops; shift-click and Space behave like a native rail', async ({ page }) => {
  test.setTimeout(75_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 360, height: 640 });
  await ready(page, '#blaster');
  await page.locator('#blaster .project-build-trigger').click();
  const dialog = page.locator('#blaster-build-details');
  const body = dialog.locator('.project-build__body');
  const rail = dialog.locator('.overlay-scroll-area__rail');
  const thumb = dialog.getByRole('scrollbar');
  await expect(thumb).toBeVisible();
  await expect(thumb).toHaveCSS('transition-property', 'none');
  // A large controlled overflow exercises several page steps, not just a
  // single short story. The spacer exists only in this browser test.
  await body.evaluate(el => {
    const spacer = document.createElement('div');
    spacer.style.cssText = 'grid-column:1/-1;height:2400px;flex:none';
    el.append(spacer);
    el.scrollTop = 0;
  });
  const measure = () => body.evaluate(el => ({ top: el.scrollTop, max: el.scrollHeight - el.clientHeight, height: el.clientHeight }));
  await expect.poll(async () => (await measure()).max).toBeGreaterThan(2000);
  await page.waitForTimeout(100);
  const bounds = (await rail.boundingBox())!;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height - 8;
  const height = (await measure()).height;
  const step = height - Math.min(40, height * .125);
  await page.mouse.click(x, y);
  await expect.poll(async () => Math.abs((await measure()).top - step)).toBeLessThanOrEqual(2);

  await thumb.press('Home');
  await page.mouse.move(x, y);
  await page.mouse.down();
  await expect.poll(async () => (await measure()).top, { timeout: 3000 }).toBeGreaterThan(step * 2);
  await page.mouse.up();
  const released = (await measure()).top;
  await page.waitForTimeout(450);
  expect((await measure()).top).toBe(released);
  await expect(rail).not.toHaveAttribute('data-paging', 'true');

  await thumb.press('Home');
  await page.keyboard.down('Shift');
  await page.mouse.click(x, bounds.y + bounds.height * .55);
  await page.keyboard.up('Shift');
  await expect.poll(async () => (await measure()).top / (await measure()).max).toBeGreaterThan(.45);

  await thumb.press('Home');
  await thumb.press('Space');
  await expect.poll(async () => Math.abs((await measure()).top - step)).toBeLessThanOrEqual(2);
  await thumb.press('Shift+Space');
  await expect.poll(async () => (await measure()).top).toBeLessThanOrEqual(1);
  await thumb.press('End');
  await expect(thumb).toHaveAttribute('aria-valuenow', '100');
  await expect(dialog.locator('.overlay-scroll-area__cue')).not.toHaveAttribute('data-more', '');
});

test('touch thumb coasts after release and immediately stops on a new touch', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const context = await browser.newContext({ baseURL: baseURL ?? 'http://127.0.0.1:4173', viewport: { width: 393, height: 640 },
    deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  try {
    await page.goto('/#blaster', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.site')).toHaveAttribute('aria-busy', 'false', { timeout: 50_000 });
    await page.locator('#blaster .project-build-trigger').tap();
    const dialog = page.locator('#blaster-build-details');
    const body = dialog.locator('.project-build__body');
    const rail = dialog.locator('.overlay-scroll-area__rail');
    const thumb = dialog.getByRole('scrollbar');
    await expect(thumb).toBeVisible();
    await body.evaluate(el => {
      const spacer = document.createElement('div');
      spacer.style.cssText = 'grid-column:1/-1;height:1600px;flex:none';
      el.append(spacer);
      el.scrollTop = 0;
    });
    await page.waitForTimeout(150);

    const cdp = await context.newCDPSession(page);
    const dispatch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const bounds = (await thumb.boundingBox())!;
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    await dispatch('touchStart', x, y);
    for (let i = 1; i <= 4; i++) {
      await page.waitForTimeout(25);
      await dispatch('touchMove', x, y + i * 5);
    }
    await dispatch('touchEnd');
    const released = await body.evaluate(el => el.scrollTop);
    await expect.poll(() => body.evaluate(el => el.scrollTop)).toBeGreaterThan(released + 4);
    await expect(rail).toHaveAttribute('data-coasting', 'true');

    const current = (await thumb.boundingBox())!;
    await dispatch('touchStart', current.x + current.width / 2, current.y + current.height / 2);
    await expect(rail).not.toHaveAttribute('data-coasting', 'true');
    const stopped = await body.evaluate(el => el.scrollTop);
    await page.waitForTimeout(180);
    await dispatch('touchEnd');
    await page.waitForTimeout(180);
    expect(Math.abs(await body.evaluate(el => el.scrollTop) - stopped)).toBeLessThanOrEqual(1);
  } finally { await context.close(); }
});
