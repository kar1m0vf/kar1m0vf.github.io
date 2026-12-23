import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
type QAWindow = Window & {
  rivenAudio: string[];
  rivenRescues: number;
  rivenStates: { state: string; at: number }[];
  rivenErrors: string[];
};

const passage = (page: Page) => page.locator('#blaster-passage');
const next = (page: Page) => page.locator('#trendyol a[data-riven-passage]');
const rescue = (page: Page) => page.locator('[data-riven-rescue]');
const route = (page: Page, kind: 'gap' | 'rail') => page.locator('[data-riven-route="' + kind + '"]');
const voice = (page: Page) => page.locator('[data-riven-voice]');

async function observe(page: Page, { noWebGL = true, sound = false } = {}) {
  await page.addInitScript(({ noWebGL, sound }) => {
    const w = window as QAWindow;
    w.rivenAudio = []; w.rivenErrors = []; w.rivenRescues = 0; w.rivenStates = [];
    if (!sound) localStorage.setItem('portfolio:sound:v1', 'false');
    window.addEventListener('riven:rescued', () => w.rivenRescues++);
    window.addEventListener('error', (event) => { if (event.message) w.rivenErrors.push(event.message); });
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (!this.muted && this.volume > 0) w.rivenAudio.push(this.currentSrc || this.src);
      return play.call(this);
    };
    if (window.AudioScheduledSourceNode) {
      const start = AudioScheduledSourceNode.prototype.start;
      AudioScheduledSourceNode.prototype.start = function (when?: number) {
        w.rivenAudio.push(this.constructor.name);
        return start.call(this, when);
      };
    }
    if (window.speechSynthesis) {
      const speak = window.speechSynthesis.speak.bind(window.speechSynthesis);
      window.speechSynthesis.speak = utterance => {
        if (utterance.volume > 0) w.rivenAudio.push(utterance.text);
        speak(utterance);
      };
    }
    if (noWebGL) {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        if (/webgl/i.test(type)) return null;
        return getContext.apply(this, [type, ...args] as Parameters<typeof getContext>);
      } as typeof getContext;
    }
    const collect = () => {
      const state = document.querySelector<HTMLElement>('[data-riven-rescue]')?.dataset.rivenRescue;
      if (state && state !== w.rivenStates.at(-1)?.state) w.rivenStates.push({state, at: performance.now()});

    };
    new MutationObserver(collect).observe(document, {
      subtree: true, childList: true, attributes: true, attributeFilter: ['data-riven-rescue'],
    });
  }, { noWebGL, sound });
}

async function ready(page: Page, hash: string) {
  await page.goto('/' + hash);
  await expect(page.locator('.site')).toHaveAttribute('aria-busy', 'false', { timeout: 30_000 });
}

async function clean(page: Page, hash: RegExp) {
  await expect(page).toHaveURL(hash);
  await expect(page.locator('[data-riven-intro-phase]')).toHaveCount(0);
  await expect(page.locator('.scene-transition')).toBeHidden();
  await expect(page.locator('.site')).not.toHaveAttribute('inert', '');
  await expect(page.locator('.site')).toHaveAttribute('aria-busy', 'false');
  await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.evaluate(() => (window as QAWindow).rivenErrors)).toEqual([]);
}

type ScrubFrame = {scroll: number; progress: number; phase: string; type: {layer: string; family: string; opacity: number}[]; top: number};

async function scrubTo(page: Page, value: number) {
  const y = await passage(page).evaluate((section, p) => {
    const frame = section.querySelector('.riven-passage__stage')!;
    const box = section.getBoundingClientRect();
    const travel = box.height - frame.getBoundingClientRect().height;
    const target = Math.round(scrollY + box.top + p * travel);
    window.scrollTo({ top: target, behavior: 'instant' });
    return target;
  }, value);
  await expect.poll(() => readProgress(page)).toBeCloseTo(value, 2);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
}

async function readProgress(page: Page) {
  return Number(await passage(page).getAttribute('data-riven-progress'));
}

async function readFrame(page: Page): Promise<ScrubFrame> {
  return passage(page).evaluate(section => ({
    scroll: scrollY,
    progress: Number((section as HTMLElement).dataset.rivenProgress),
    phase: (section as HTMLElement).dataset.rivenPhase ?? '',
    type: Array.from(section.querySelectorAll<HTMLElement>('[data-riven-words]'))
      .map(line => ({layer: line.dataset.rivenWords ?? '', family: getComputedStyle(line).fontFamily,
        opacity: Number(getComputedStyle(line).opacity)})),
    top: Math.round(section.querySelector('.riven-passage__stage')!.getBoundingClientRect().top * 100) / 100,
  }));
}

async function shot(page: Page) {
  const {width, height} = page.viewportSize()!;
  const png = await page.screenshot({scale: 'css', caret: 'hide', clip: {
    x: Math.round(width * .07), y: Math.round(height * .21),
    width: Math.round(width * .86), height: Math.round(height * .62),
  }});
  return sharp(png).removeAlpha().resize(142, 85).raw().toBuffer();
}

// Ring struts and wreckage intentionally move at rest. Check optical ink in
// isolation, not a whole frame whose atmospheric clock must remain running.
async function inkShot(page:Page) {
  const png=await passage(page).locator('.riven-passage__phrase').screenshot({style:'.riven-passage__phrase { background:#070709!important }'});
  return sharp(png).removeAlpha().resize(240,45).raw().toBuffer();
}

function changedPixels(a: Buffer, b: Buffer) {
  expect(a.length).toBe(b.length);
  let changed = 0;
  for (let i = 0; i < a.length; i += 3) {
    if (Math.max(Math.abs(a[i]! - b[i]!), Math.abs(a[i + 1]! - b[i + 1]!), Math.abs(a[i + 2]! - b[i + 2]!)) > 10) changed++;
  }
  return changed / (a.length / 3);
}

async function physicalScroll(page: Page, distance: number) {
  const {width, height} = page.viewportSize()!;
  const x = Math.round(width * .28);
  if (!await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    await page.mouse.move(x, Math.round(height * .59));
    await page.mouse.wheel(0, distance);
    return;
  }
  const session = await page.context().newCDPSession(page);
  const start = Math.round(height * (distance > 0 ? .76 : .29));
  try {
    await session.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y: start}]});
    for (let i = 1; i <= 12; i++) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove', touchPoints: [{x, y: start - distance * i / 12}],
      });
      await page.waitForTimeout(23);
    }
    await page.waitForTimeout(90);
    await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  } finally {
    await session.detach();
  }
}

test('the passage holds a painted frame while stopped and reproduces it exactly going backwards', async ({page}) => {
  test.setTimeout(85_000);
  await observe(page);
  await ready(page, '#blaster-passage');
  const pin = passage(page).locator('.riven-passage__stage');
  await expect(pin).toHaveCSS('position', 'sticky');
  await page.evaluate(() => document.fonts.ready);
  await scrubTo(page, .24);
  const black = await shot(page);
  await scrubTo(page, .43);
  await expect(passage(page).getByText('Leave a light on for me.', {exact: true}).first()).toBeAttached();
  const human = await shot(page), humanInk = await inkShot(page);
  const held = await readFrame(page);
  expect(Math.abs(held.top)).toBeLessThan(2);
  expect(held.phase).toBe('line');
  expect(held.type.find(layer => layer.layer === 'human')).toMatchObject({family: /Instrument Serif/i, opacity: 1});
  expect(changedPixels(black, human), 'painted white line differs from black hold').toBeGreaterThan(.003);

  await page.waitForTimeout(680);
  expect(await readFrame(page)).toEqual(held);
  expect(changedPixels(humanInk, await inkShot(page)), 'no clock changes the inscription').toBeLessThan(.002);

  await scrubTo(page, .67);
  await expect(passage(page)).toHaveAttribute('data-riven-phase', 'recover');
  const recovery = await shot(page), recoveredInk=await inkShot(page);
  await scrubTo(page, .84);
  const sky = await shot(page), orbitInk=await inkShot(page);
  const game = await readFrame(page);
  expect(game.phase).toBe('orbit');
  const inscription = game.type.find(layer => layer.layer === 'orbit');
  expect(inscription?.family).toMatch(/Riven Display/i);
  expect(inscription?.opacity).toBeGreaterThan(.1);
  expect(changedPixels(recovery, sky), 'actual painted sky and typography differ from the recovery frame').toBeGreaterThan(.018);
  expect(changedPixels(human, sky), 'sky turns into a different palette, not just a new phase label').toBeGreaterThan(.02);

  await scrubTo(page, .94);
  await scrubTo(page, .84);
  expect(await readFrame(page)).toEqual(game);
  expect(changedPixels(orbitInk, await inkShot(page)), 'game inscription is reversible too').toBeLessThan(.002);
  await scrubTo(page, .67);
  expect(changedPixels(recoveredInk, await inkShot(page)), 'the optical surface is identical on return').toBeLessThan(.002);
  await scrubTo(page, .43);
  expect(await readFrame(page)).toEqual(held);
  expect(changedPixels(humanInk, await inkShot(page)), 'same original ink after backward scrolling').toBeLessThan(.002);
  await clean(page, /#blaster-passage$/);
  expect(await page.evaluate(() => (window as QAWindow).rivenAudio)).toEqual([]);
});

type LineGeometry = {name: string; text: string; lines: number; left: number; right: number; parentWidth: number; glassVisible: boolean; whitespace: string};

async function lineGeometry(page: Page): Promise<LineGeometry[]> {
  return passage(page).locator('[data-riven-words]').evaluateAll(words => words.map(node => {
    const layer = node as HTMLElement;
    // Native endpoints remain in layout while the bounded glass surface owns the in-between.
    const lines = [...layer.querySelectorAll('[data-riven-token]')].map(slot => slot.getBoundingClientRect());
    const css = getComputedStyle(layer);
    return {name: layer.dataset.rivenWords ?? '', text: layer.textContent?.trim() ?? '',
      lines: new Set(lines.map(rect => Math.round(rect.top))).size,
      left: Math.min(...lines.map(rect => rect.left)), right: Math.max(...lines.map(rect => rect.right)),
      parentWidth: layer.getBoundingClientRect().width, glassVisible: layer.parentElement!.hasAttribute('data-lens-active'), whitespace: css.whiteSpace};
  }));
}

test('both letterforms stay on one fitted line throughout recovery, even if the game face cannot load', async ({page}) => {
  test.setTimeout(85_000);
  await observe(page);
  await page.setViewportSize({width: 320, height: 568});
  const measure = async (fallback: boolean) => {
    for (const [width, height] of [[320, 568], [375, 812], [390, 844]]) {
      await page.setViewportSize({width: width!, height: height!});
      await scrubTo(page, .66);
      await expect(passage(page)).toHaveAttribute('data-riven-phase', 'recover');
      const recovering = await lineGeometry(page);
      const receiver = passage(page).locator('[data-riven-receiver]');
      await expect(receiver).toBeVisible();
      await scrubTo(page, .76);
      await expect(passage(page)).toHaveAttribute('data-riven-phase', 'orbit');
      const finished = await lineGeometry(page);
      for (const [index, phrase] of finished.entries()) {
        expect(phrase.text).toBe('Leave a light on for me.');
        expect(phrase.lines, `${phrase.name} on ${width}px, fallback=${fallback}`).toBe(1);
        expect(phrase.whitespace).toBe('nowrap');
        expect(phrase.left).toBeGreaterThan(8);
        expect(phrase.right).toBeLessThan(width! - 8);
        expect(phrase.left).toBeCloseTo(recovering[index]!.left, 0);
        expect(phrase.right).toBeCloseTo(recovering[index]!.right, 0);
      }
      expect(recovering[1]!.glassVisible).toBe(!fallback);
      expect(finished[1]!.glassVisible).toBe(false);
      const firstWidth = finished[0]!.right - finished[0]!.left;
      const secondWidth = finished[1]!.right - finished[1]!.left;
      expect(Math.abs(firstWidth - secondWidth) / firstWidth).toBeLessThan(fallback ? .18 : .13);
    }
  };
  await ready(page, '#blaster-passage');
  await page.evaluate(() => document.fonts.ready);
  await measure(false);
  await page.goto('about:blank'); // fresh document: a same-fragment navigation retains loaded FontFace objects
  await page.route('**/RivenDisplay-Regular.ttf', route => route.abort());
  await ready(page, '#blaster-passage');
  await page.evaluate(() => document.fonts.ready);
  await measure(true);
});

test('the inscription recovers from the light and rewinds to the same registered ink', async ({page}) => {
  test.setTimeout(85_000);
  await observe(page);
  await page.setViewportSize({width: 320, height: 568});
  await ready(page, '#blaster-passage');
  await page.evaluate(() => document.fonts.ready);
  const glass = passage(page).locator('.riven-passage__lens');
  const pose = () => glass.evaluate(el => {
    const svg=el as unknown as SVGSVGElement;
    return {frozen:svg.animationsPaused(),time:svg.getCurrentTime(),visible:getComputedStyle(svg).display,
      outlines:[...svg.querySelectorAll('path')].map(x=>{const b=x.getBBox();return [b.x,b.y,b.width,b.height];})};
  });
  await scrubTo(page,.45);
  await expect(glass.locator('path').first()).toBeAttached();
  await scrubTo(page,.57);
  expect((await pose()).visible).toBe('none');
  await scrubTo(page,.625);
  const before=await pose();
  await scrubTo(page,.667);
  const halfway=await pose();
  expect(halfway.visible).not.toBe('none'); expect(halfway.frozen).toBe(true);
  expect(halfway.outlines.length).toBeGreaterThan(10);
  expect(halfway.outlines).not.toEqual(before.outlines);
  await page.waitForTimeout(250);
  expect(await pose()).toEqual(halfway);
  await scrubTo(page,.76);
  expect((await pose()).visible).toBe('none');
  await scrubTo(page,.667);
  expect(await pose()).toEqual(halfway);
});

test('native wheel or touch changes scrub progress both ways without locking the site', async ({page, browserName}) => {
  if (browserName !== 'chromium' && await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    test.skip(true, 'Chromium DevTools performs physical touch injection; same-position poses are tested separately.');
  }
  await observe(page);
  await ready(page, '#blaster-passage');
  await scrubTo(page, .35);
  const {height} = page.viewportSize()!;
  const origin = await readFrame(page);
  await physicalScroll(page, Math.round(height * .25));
  await expect.poll(() => readProgress(page)).toBeGreaterThan(origin.progress + .04);
  const forward = await readFrame(page);
  await physicalScroll(page, -Math.round(height * .19));
  await expect.poll(() => readProgress(page)).toBeLessThan(forward.progress - .025);
  await clean(page, /#blaster-passage$/);
  expect(await page.evaluate(() => scrollY)).toBeLessThan(forward.scroll);
});

test('Next and Back/Forward use the actual passage anchor, never a timed overlay', async ({page}) => {
  await observe(page);
  await ready(page, '#trendyol');
  await next(page).scrollIntoViewIfNeeded();
  const previous = await page.evaluate(() => scrollY);
  await expect(next(page)).toHaveAttribute('href', '#blaster-passage');
  await next(page).click();
  await clean(page, /#blaster-passage$/);
  const start = await readFrame(page);
  expect(start.progress).toBeLessThan(.015);
  await scrubTo(page, .48);
  await page.goBack();
  await clean(page, /#trendyol$/);
  await expect.poll(async () => Math.abs(await page.evaluate(() => scrollY) - previous)).toBeLessThan(2);
  await page.goForward();
  await clean(page, /#blaster-passage$/);
  await expect.poll(async () => Math.abs(await page.evaluate(() => scrollY) - start.scroll)).toBeLessThan(2);
  await expect.poll(() => readProgress(page)).toBeLessThan(.015);
  await scrubTo(page, .33);
  const skip = page.locator('[data-riven-skip-passage]');
  await expect(skip).toBeVisible();
  await skip.click();
  await clean(page, /#blaster$/);
  await expect(rescue(page)).not.toHaveAttribute('data-riven-in-passage', '');
  await expect(route(page, 'gap')).toBeInViewport();
});

test('the ship arrives automatically only once the visitor reaches the playable scene', async ({ page }) => {
  await observe(page);
  await ready(page, '#blaster-passage');
  for (const progress of [.70, .93]) {
    await scrubTo(page, progress);
    await expect(rescue(page)).toHaveAttribute('data-riven-in-passage', '');
    const y = await page.evaluate(() => scrollY);
    await page.waitForTimeout(1590);
    await expect(rescue(page)).toHaveAttribute('data-riven-rescue', 'waiting');
    await expect(route(page, 'gap')).toHaveCount(0);
    expect(await page.evaluate(() => scrollY)).toBe(y);
    await clean(page, /#blaster-passage$/);
  }
  const ship = page.locator('[data-riven-ship="hero"]');
  const outside = await ship.boundingBox();
  await page.locator('#blaster').evaluate(section => {
    scrollTo({top: scrollY + section.getBoundingClientRect().top + 2, behavior: 'instant'});
  });
  await expect.poll(() => readProgress(page)).toBeGreaterThanOrEqual(.996);
  await expect(rescue(page)).not.toHaveAttribute('data-riven-in-passage', '');
  await expect(rescue(page)).toHaveAttribute('data-riven-auto-play', 'running');
  const originalY = await page.evaluate(() => scrollY);
  // Take the real scene out of view before the arrival finishes. It must not
  // quietly consume the animation while the visitor is reading the transition.
  await scrubTo(page, .92);
  await expect(rescue(page)).toHaveAttribute('data-riven-auto-play', 'paused');
  await page.waitForTimeout(1520);
  await expect(rescue(page)).toHaveAttribute('data-riven-rescue', 'arrival');
  await expect(route(page, 'gap')).toHaveCount(0);
  await page.locator('#blaster').evaluate(section => {
    scrollTo({top: scrollY + section.getBoundingClientRect().top + 2, behavior: 'instant'});
  });
  await expect.poll(() => readProgress(page)).toBeGreaterThanOrEqual(.996);
  await expect(rescue(page)).not.toHaveAttribute('data-riven-in-passage', '');
  await expect(rescue(page)).toHaveAttribute('data-riven-rescue', 'lit');
  const after = await ship.boundingBox();
  expect(after && outside ? Math.abs(after.width - outside.width) : 0).toBeGreaterThan(20);
  expect(Math.abs(await page.evaluate(() => scrollY) - originalY)).toBeLessThan(2);
  const states = await page.evaluate(() => (window as QAWindow).rivenStates.map(value => value.state));
  expect(states).toEqual(['waiting', 'arrival', 'lit']);
  expect(await page.evaluate(() => (window as QAWindow).rivenAudio)).toEqual([]);
  await expect(route(page, 'gap')).not.toBeFocused();
  await expect(route(page, 'rail')).not.toBeFocused();
  await expect(page.locator('[data-riven-beacon]')).toHaveCount(0);
  await clean(page, /#blaster-passage$/);
});

test('after automatic arrival, route selection changes the flight and lets visitors retry', async ({ page }) => {
  await observe(page);
  await ready(page, '#blaster');
  await expect(rescue(page)).not.toHaveAttribute('data-riven-in-passage', '');
  await expect(rescue(page)).toHaveAttribute('data-riven-rescue', 'lit');
  await expect(voice(page)).toContainText(/I see it/i);
  await expect(route(page, 'gap')).not.toBeFocused();
  await expect(route(page, 'gap')).toBeInViewport({ratio: .99});
  await expect(route(page, 'rail')).toBeInViewport({ratio: .99});
  const ship = page.locator('[data-riven-ship="hero"]');
  const originalY = await page.evaluate(() => scrollY);
  await route(page, 'rail').press('Space');
  await expect(rescue(page)).toHaveAttribute('data-riven-rescue', 'retry');
  await expect(voice(page)).toContainText(/Try the gap/i);
  await expect(route(page, 'gap')).toBeEnabled();
  expect(await page.evaluate(() => (window as QAWindow).rivenRescues)).toBe(0);
  const before = await ship.boundingBox();
  await route(page, 'gap').press('Enter');
  await expect(rescue(page)).toHaveAttribute('data-riven-rescue', 'rescued');
  await expect(voice(page)).toContainText(/Made it/i);
  expect(Math.abs(await page.evaluate(() => scrollY) - originalY)).toBeLessThan(2);
  await expect.poll(async () => {
    const now = await ship.boundingBox();
    return now && before ? Math.hypot(now.x - before.x, now.y - before.y) : 0;
  }).toBeGreaterThan(12);
  await expect(rescue(page).getByRole('link', { name: 'Continue to contact' })).toBeFocused();
  const play = page.locator('.riven-release-strip a[href="#blaster-lab"]');
  await play.focus();
  expect(await page.evaluate(() => (window as QAWindow).rivenRescues)).toBe(1);
  const states = await page.evaluate(() => (window as QAWindow).rivenStates);
  const time = (state: string) => states.find(s => s.state === state)?.at ?? 0;
  expect(states.map(s => s.state)).toEqual(['waiting', 'arrival', 'lit', 'retry', 'flying', 'rescued']);
  expect(time('lit') - time('arrival')).toBeGreaterThan(850);
  expect(time('rescued') - time('flying')).toBeGreaterThan(600);
  await play.press('Enter');
  const game = page.locator('#blaster-lab .mini-blaster');
  await game.getByRole('button', { name: 'Play 15 seconds', exact: true }).click();
  await expect(game).toHaveAttribute('data-phase', 'running');
  await game.getByRole('button', { name: 'Pause Mini Blaster' }).click();
  await expect(game).toHaveAttribute('data-phase', 'paused');
  const release = page.locator('a[href="https://github.com/kar1m0vf/blaster-game/releases/tag/v1.3.0"]').first();
  await expect(release).toBeVisible();
});

test('reduced-motion path skips the cinematic but can rescue and visit contact', async ({ page }) => {
  await observe(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page, '#trendyol');
  await next(page).click();
  await clean(page, /#blaster$/);
  const bridge = await passage(page).boundingBox();
  expect(bridge!.height).toBeLessThanOrEqual(page.viewportSize()!.height * .25);
  await expect(route(page, 'gap')).toBeInViewport();
  await expect(rescue(page)).toHaveAttribute('data-riven-rescue', 'lit');
  expect(await page.evaluate(() => (window as QAWindow).rivenStates.map(value => value.state))).toEqual(['waiting', 'lit']);
  await route(page, 'gap').click();
  await expect(rescue(page)).toHaveAttribute('data-riven-rescue', 'rescued');
  await rescue(page).getByRole('link', { name: 'Continue to contact' }).click();
  await clean(page, /#contact$/);
  await expect(page.locator('#contact .thread-sculpture')).toHaveAttribute('data-renderer', 'fallback');
  const poster = page.locator('#contact img[src$="/lancer-poster.webp"]');
  await expect(poster).toBeVisible();
  await expect.poll(() => poster.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(100);
  await expect(page.getByRole('link', { name: 'Email Kamil Kerimov' })).toBeInViewport();
  await expect(page.locator('#contact')).toHaveAttribute('data-riven-echo', '');
});

test('scrolling in naturally does not gate the rescue, and direct contact needs no rescue', async ({ page }) => {
  await observe(page);
  await ready(page, '#trendyol');
  await page.locator('#blaster').evaluate(section => {
    scrollTo({top: scrollY + section.getBoundingClientRect().top + 2, behavior: 'instant'});
  });
  await expect.poll(() => readProgress(page)).toBeGreaterThanOrEqual(.996);
  await expect(rescue(page)).not.toHaveAttribute('data-riven-in-passage', '');
  await expect(rescue(page)).toBeInViewport();
  await clean(page, /#trendyol$/);
  await ready(page, '#contact');
  await clean(page, /#contact$/);
  await expect(page.locator('#contact')).not.toHaveAttribute('data-riven-echo', '');
  await expect(page.getByRole('link', { name: 'Email Kamil Kerimov' })).toBeInViewport();
});

test('rotation preserves the frame during the Blaster passage', async ({ page }) => {
  await page.setViewportSize({width: 390, height: 844});
  await observe(page);
  await ready(page, '#trendyol');
  await next(page).click();
  await clean(page, /#blaster-passage$/);
  await expect(passage(page)).toHaveAttribute('data-riven-progress', /^0\./);
  await scrubTo(page, .69);

  for (const viewport of [{width: 844, height: 390}, {width: 390, height: 844}]) {
    await page.evaluate(() => {
      document.body.removeAttribute('data-qa-orientation-jump');
      window.addEventListener('portfolio:scene-jump',
        () => document.body.setAttribute('data-qa-orientation-jump', ''), { once: true });
    });
    await page.setViewportSize(viewport);
    await expect(page.locator('body')).toHaveAttribute('data-qa-orientation-jump', '');
    await expect.poll(async () => {
      const frame = await readFrame(page);
      return Math.max(Math.abs(frame.progress - .69), Math.abs(frame.top) / viewport.height);
    }).toBeLessThan(.015);
  }
});

test('Contact stays in view when a motion preference change is followed by rotation', async ({ page }) => {
  await page.setViewportSize({width: 320, height: 568});
  await observe(page);
  await ready(page, '#contact');
  const contact = page.locator('#contact');
  const top = () => contact.evaluate(element => Math.abs(element.getBoundingClientRect().top));
  await expect.poll(top).toBeLessThan(2);
  await page.setViewportSize({width: 568, height: 320});
  await expect.poll(top).toBeLessThan(2);

  await contact.evaluate(element => element.scrollIntoView({behavior: 'instant'}));
  await page.emulateMedia({reducedMotion: 'reduce'});
  await expect(passage(page).locator('.riven-passage__art')).toBeHidden();
  await expect.poll(top).toBeLessThan(2);

  await page.setViewportSize({width: 390, height: 844});
  await expect.poll(top).toBeLessThan(2);
  await expect(page).toHaveURL(/#contact$/);
});

test('Russian transmission carries its final period and keeps both faces on one line', async ({page}) => {
  test.setTimeout(85_000);
  await observe(page);
  await page.setViewportSize({width:393,height:744});
  await ready(page, '?lang=ru#blaster-passage');
  const inscription = passage(page).locator('.riven-passage__phrase');
  await scrubTo(page,.43);
  await expect(inscription.locator('.riven-passage__tittle')).toHaveCount(1);
  await page.evaluate(() => document.fonts.ready);
  for (const [width,height] of [[393,744],[320,568],[852,330]]) {
    await page.setViewportSize({width:width!,height:height!});
    await scrubTo(page,.43);
    await scrubTo(page,.67);
    await expect(inscription).toHaveAttribute('data-lens-active','');
    const line=await lineGeometry(page);
    for(const face of line) {
      expect(face.text).toBe('Не гаси свет.');
      expect(face.lines).toBe(1);
      expect(face.left).toBeGreaterThanOrEqual(0);
      expect(face.right).toBeLessThanOrEqual(width!);
    }
    const error = await inscription.evaluate(node => {
      const token=node.querySelector<HTMLElement>('[data-riven-words="human"] [data-riven-token="свет."]')!;
      const emitter=node.querySelector('[data-riven-receiver]')!.getBoundingClientRect();
      const baseline=node.querySelector('[data-lens-baseline]')!.getBoundingClientRect().y;
      const period=document.createRange();
      period.setStart(token.firstChild!,4); period.setEnd(token.firstChild!,5);
      const size=parseFloat(getComputedStyle(token).fontSize);
      return Math.hypot(emitter.x+emitter.width/2-period.getBoundingClientRect().left-size*.1065,
        emitter.y+emitter.height/2-baseline+size*.0435);
    });
    expect(error).toBeLessThan(1);
    const held=await inkShot(page);
    await scrubTo(page,.84); await scrubTo(page,.67);
    expect(changedPixels(held,await inkShot(page))).toBeLessThan(.002);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(passage(page).locator('.riven-passage__art')).toBeHidden();
  await expect(passage(page).locator('.riven-passage__still')).toHaveText('Не гаси свет.');
});
