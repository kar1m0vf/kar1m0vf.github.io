import { expect, test, type Page } from '@playwright/test';
import { selectedWork, workPath } from '../../src/data/work';

const galleryCounts = { raceflow: 3, abb: 1, shadowops: 3, nar: 5, trendyol: 1, blaster: 3 } as const;
const photoLabel = (index: number, total: number) => `${String(index).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

const viewer = (page: Page) => page.getByRole('dialog', { name: /image viewer/i });
const ready = (page: Page) => expect(page.locator('.site')).toHaveAttribute('aria-busy', 'false', { timeout: 25000 });

test('all six covers open the shared viewer, including single photographs with inactive arrows', async ({ page }) => {
  test.setTimeout(90000);
  for (const project of selectedWork) {
    await page.goto(workPath(project));
    const opener = page.locator('.cover > button');
    await opener.click();
    const dialog = viewer(page);
    await expect(dialog).toBeVisible();
    await expect(page.locator('.cover a[href^="/media/"]')).toHaveCount(0);
    await expect.poll(() => dialog.locator('img').first().evaluate(e => (e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const count = galleryCounts[project.scene];
    const single = count === 1;
    await expect(dialog.locator('.media-lightbox__footer')).toContainText(photoLabel(1, count));
    for (const name of ['Previous','Next']) {
      const button = dialog.getByRole('button', { name, exact: true });
      await expect(button).toBeVisible();
      if (single) {
        await expect(button).toBeDisabled();
        await expect(button).toHaveCSS('cursor', 'not-allowed');
      } else await expect(button).toBeEnabled();
    }
    await page.keyboard.press('ArrowRight');
    await expect(dialog.locator('.media-lightbox__footer')).toContainText(photoLabel(single ? 1 : 2, count));
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
    await expect(page).toHaveURL(new RegExp(workPath(project) + '$'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('Back closes a gallery before leaving the article and Forward restores its frame', async ({ page }) => {
  await page.goto('/work/nar-patisserie/');
  const opener = page.locator('.cover figcaption button');
  await opener.click();
  const dialog = viewer(page);
  await dialog.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(dialog.locator('.media-lightbox__footer')).toContainText(photoLabel(2, galleryCounts.nar));
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
  await page.goForward();
  await expect(dialog.locator('.media-lightbox__footer')).toContainText(photoLabel(2, galleryCounts.nar));
  await page.reload();
  await expect(dialog.locator('.media-lightbox__footer')).toContainText(photoLabel(2, galleryCounts.nar));
  await dialog.getByRole('button', { name: 'Zoom in' }).click();
  await expect(dialog.locator('output')).toHaveText('150%');
  await dialog.getByRole('button', { name: 'Fit image' }).click();
  await expect(dialog.locator('output')).toHaveText('100%');
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/\/work\/nar-patisserie\/$/);
});

test('browser and article navigation remember the selected work and active chapter', async ({ page }) => {
  test.setTimeout(100000);
  await page.goto('/#work');
  await ready(page);
  const work = page.locator('#work');
  await work.getByRole('tab', { name: 'ShadowOps' }).click();
  await work.getByRole('link', { name: 'Case study' }).click();
  await expect(page).toHaveURL(/\/work\/shadowops\/$/);
  await page.goBack();
  await ready(page);
  await expect(work).toBeInViewport();
  await expect(work.getByRole('tab', { selected: true })).toHaveAccessibleName('ShadowOps');
  await work.getByRole('link', { name: 'Try it here' }).click();
  await expect(page).toHaveURL(/#shadowops$/);
  await ready(page);
  await expect(page.locator('#shadowops')).toBeInViewport();
  await page.goBack();
  await ready(page);
  await expect(work).toBeInViewport();
  await page.goForward();
  await ready(page);
  await expect(page.locator('#shadowops')).toBeInViewport();
  await page.locator('#shadowops .lab__next').click();
  await ready(page);
  await page.locator('#nar .lab__head a').click();
  await ready(page);
  await expect(work.getByRole('tab', { selected: true })).toHaveAccessibleName('Nar Patisserie');
  await work.getByRole('link', { name: 'Case study' }).click();
  await page.locator('a[rel=next]').click();
  const headerWork = page.locator('header a[href$="#work"]');
  if (await headerWork.isVisible()) await headerWork.click();
  else {
    await page.getByRole('button', { name: 'Open K Control' }).click();
    await page.getByRole('navigation', { name: 'K Control destinations' }).locator('a[href$="#work"]').click();
  }
  await ready(page);
  await expect(work.getByRole('tab', { selected: true })).toHaveAccessibleName('Trendyol Price Tracker');
});

test('the heading arrow returns to the exact entry point and keeps the soundtrack playing', async ({ page }) => {
  await page.addInitScript(() => {
    const audioContexts: AudioContext[] = [];
    Object.assign(window, { audioContexts });
    window.AudioContext = class extends window.AudioContext {
      constructor(options?: AudioContextOptions) {
        super(options);
        audioContexts.push(this);
      }
    };
  });
  await page.goto('/#work');
  await ready(page);
  const music = page.getByRole('button', { name: 'Background music' });
  await music.click();
  await expect(music).toHaveAttribute('aria-pressed', 'true');
  const checkAudio = () => page.evaluate(() => {
    const contexts = (window as Window & { audioContexts?: AudioContext[] }).audioContexts ?? [];
    return { count: contexts.length, running: contexts[0]?.state === 'running', time: contexts[0]?.currentTime ?? 0 };
  });
  const before = await checkAudio();
  const gallery = page.locator('#work');
  await gallery.getByRole('tab', { name: 'Nar Patisserie' }).click();
  const open = gallery.getByRole('link', { name: 'Case study' });
  await open.click();
  const heading = page.getByRole('heading', { level: 1, name: 'Nar Patisserie' });
  await expect(heading).toBeFocused();
  const back = page.getByRole('link', { name: 'Back', exact: true });
  await expect(back).toBeVisible();
  const firstLine = await heading.evaluate(element => {
    const text = document.createRange();
    text.selectNodeContents(element);
    return text.getClientRects()[0]!.left;
  });
  expect((await back.boundingBox())!.x).toBeLessThan(firstLine);
  await expect(page.getByRole('navigation', { name: 'Professional profiles' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Let’s talk.' })).toHaveCount(0);
  await page.locator('a[rel=next]').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Trendyol Price Tracker' })).toBeFocused();
  await back.click();
  await expect(heading).toBeFocused();
  await back.click();
  await expect(page).toHaveURL(/#work$/);
  await expect(open).toBeFocused();
  await expect(gallery).toBeInViewport();
  await expect(page.locator('.site-loader')).toHaveCount(0);
  await expect(music).toHaveAttribute('aria-pressed', 'true');
  const after = await checkAudio();
  expect(after).toMatchObject({ count: 1, running: true });
  expect(after.time).toBeGreaterThan(before.time);
});

test('a direct case study is interactive even when the 3D modules are blocked', async ({ page }) => {
  let sceneRequests = 0;
  await page.route(/\/assets\/(createThreadScene|createMiddleScene|threadLight)-/, route => {
    sceneRequests++;
    return route.abort();
  });
  await page.goto('/work/abb-digital-documents/');
  await expect(page.getByRole('button', { name: 'Background music' })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  const lines = await page.getByRole('heading', { level: 1 }).evaluate(element => {
    const text = document.createRange();
    text.selectNodeContents(element);
    const start = element.getBoundingClientRect().left;
    return Array.from(text.getClientRects(), rect => rect.left - start);
  });
  expect(lines.length).toBeGreaterThan(1);
  expect(lines[0]).toBeGreaterThan(40);
  expect(lines[1]).toBe(0);
  await expect(page.locator('.cover > button')).toBeEnabled();
  await expect(page.locator('.site-loader, .portfolio-home')).toHaveCount(0);
  expect(sceneRequests).toBe(0);
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.locator('#work').getByRole('tab', { selected: true })).toHaveAccessibleName('ABB Digital Documents');
  await expect(page.locator('.site-loader')).toHaveCount(0);
});

test('the price explainer animates both directions and returns keyboard focus', async ({ page }) => {
  await page.goto('/#trendyol');
  await ready(page);
  const toggle = page.locator('.signal-world__toggle');
  const panel = page.locator('.signal-world__reveal');
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(panel).toHaveCSS('height','0px');
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect.poll(() => panel.evaluate(e => e.clientHeight)).toBeGreaterThan(80);
  await panel.getByRole('button').first().focus();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(panel).toHaveCSS('height','0px');
  expect(await panel.evaluate(e => getComputedStyle(e).transitionDuration)).not.toBe('0s');
});

test('details support Back, Forward and Escape without leaving the demo', async ({ page }) => {
  await page.goto('/#abb');
  await ready(page);
  const opener = page.locator('#abb .project-build-trigger');
  const dialog = page.locator('#abb-build-details');
  await opener.click();
  await expect(dialog).toBeVisible();
  await page.goBack();
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
  await page.goForward();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(/#abb$/);
  await expect(page.locator('#abb')).toBeInViewport();
});

test('Case study waits for the details exit and Back returns to the closed demo', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#abb');
  await ready(page);
  const opener = page.locator('#abb .project-build-trigger');
  const dialog = page.locator('#abb-build-details');
  // A busy frame can delay the CSS timeline beyond the old 320 ms timer.
  await page.addStyleTag({ content: `
    #abb-build-details[data-state="closing"] .project-build__surface {
      animation-delay: 100ms;
      animation-duration: 450ms;
    }
  ` });
  await opener.click();
  await dialog.evaluate(element => {
    const el = element as HTMLDialogElement;
    el.addEventListener('animationend', event => {
      if (event.animationName !== 'project-build-exit') return;
      el.dataset.testExit = `${location.pathname}${location.hash}:${el.open}`;
    });
  });

  await dialog.getByRole('link', { name: 'Case study' }).click();
  const article = page.getByRole('heading', { level: 1, name: 'ABB Digital Documents' });
  await expect(article).toBeFocused();
  await expect(dialog).toHaveAttribute('data-test-exit', '/#abb:true');
  await expect(dialog).not.toHaveAttribute('open');
  await expect(page.locator('body')).not.toHaveClass(/k-control-open/);

  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page).toHaveURL(/#abb$/);
  await expect(opener).toBeFocused();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('#abb')).toBeInViewport();
  await page.goForward();
  await expect(article).toBeFocused();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.site-loader')).toHaveCount(0);
});

test('a disabled details animation cannot strand the Case study navigation', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#abb');
  await ready(page);
  const dialog = page.locator('#abb-build-details');
  await page.addStyleTag({ content: '#abb-build-details[data-state="closing"] .project-build__surface { animation: none; }' });
  await page.locator('#abb .project-build-trigger').click();
  await dialog.getByRole('link', { name: 'Case study' }).click();
  await expect(page).toHaveURL(/\/work\/abb-digital-documents\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'ABB Digital Documents' })).toBeFocused();
  await expect(dialog).not.toHaveAttribute('open');
  await expect(page.locator('body')).not.toHaveClass(/k-control-open/);
});
