import { expect, test, type Page } from '@playwright/test';

const picker = (p: Page, placement: 'header' | 'menu' = 'header') => p.locator('.language-picker--' + placement);
const activeLanguage = (p: Page, language: 'en' | 'ru') => expect(p.locator('html')).toHaveAttribute('lang', language);
const ready = (p: Page) => expect(p.locator('.site')).toHaveAttribute('aria-busy','false',{timeout:45000});
const pick = (p: Page, language: 'en' | 'ru', inMenu = false) => picker(p,inMenu ? 'menu' : 'header').getByRole('button', {name:language === 'ru' ? 'Русский' : 'English', exact:true}).click();
test.use({reducedMotion:'reduce'});

test('desktop language choice stays in the same document and preserves gallery history and zoom', async ({page,context}) => {
  await page.setViewportSize({width:1360,height:800});
  await page.goto('/work/nar-patisserie/');
  await ready(page);
  const originTime = await page.evaluate(()=>performance.timeOrigin);
  const title = await page.title();
  await expect(picker(page).getByRole('button',{name:'English'})).toHaveAttribute('aria-pressed','true');
  await pick(page,'ru');
  await activeLanguage(page,'ru');
  await expect(page).toHaveURL(/\/ru\/work\/nar-patisserie\/$/);
  expect(await page.evaluate(()=>performance.timeOrigin)).toBe(originTime);
  expect(await page.evaluate(()=>localStorage.getItem('portfolio:locale:v1'))).toBe('ru');
  await expect(page).toHaveTitle(/Камиль Керимов/);
  await page.locator('.cover > button').click();
  const gallery=page.locator('.media-lightbox');
  await gallery.getByRole('button',{name:'Далее',exact:true}).click();
  await expect(gallery.locator('.media-lightbox__footer')).toContainText('02 / 05');
  await gallery.getByRole('button',{name:'Увеличить',exact:true}).click();
  await expect(gallery.locator('output')).toHaveText('150%');

  // A modal traps focus. Use an independent tab to exercise a real browser
  // storage event instead of clicking through an inert overlay.
  const other=await context.newPage();
  await other.setViewportSize({width:1360,height:800});
  await other.goto('/work/nar-patisserie/');
  await activeLanguage(other,'ru');
  await pick(other,'en');
  await activeLanguage(page,'en');
  await expect(gallery.getByRole('button',{name:'Next',exact:true})).toBeVisible();
  await expect(gallery.locator('.media-lightbox__footer')).toContainText('02 / 05');
  await expect(gallery.locator('output')).toHaveText('150%');
  expect(await page.evaluate(()=>performance.timeOrigin)).toBe(originTime);
  await expect(page).toHaveTitle(title);
  await other.close();
  await page.goBack();
  await expect(gallery).toHaveCount(0);
  await expect(page.locator('.cover > button')).toBeFocused();
  await page.goForward();
  await expect(gallery.locator('.media-lightbox__footer')).toContainText('02 / 05');
  await activeLanguage(page,'en');
});

test('mobile keeps the switch in K Control and explicit language beats saved preference', async ({page})=>{
  await page.setViewportSize({width:393,height:800});
  await page.goto('/work/baku-raceflow/?lang=ru');
  await ready(page);
  await activeLanguage(page,'ru');
  await expect(picker(page)).toBeHidden();
  await page.getByRole('button',{name:'Открыть K Control',exact:true}).click();
  const dialog = page.locator('#k-control-dialog');
  await expect(dialog).toBeVisible();
  await expect(picker(page,'menu').getByRole('button',{name:'Русский'})).toHaveAttribute('aria-pressed','true');
  await pick(page,'en',true);
  await activeLanguage(page,'en');
  await expect(dialog).toBeVisible();
  await expect(picker(page,'menu').getByRole('button',{name:'English'})).toBeFocused();
  await dialog.getByRole('button',{name:'Close K Control',exact:true}).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await activeLanguage(page,'en');
  await page.goto('/work/baku-raceflow/?lang=ru');
  await activeLanguage(page,'ru');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kamilkerimov.com/ru/work/baku-raceflow/');
  await expect(page).toHaveURL(/\/ru\/work\/baku-raceflow\/$/);
});

test('K MENU branding and language controls stay fixed beside close while the menu scrolls', async ({page}) => {
  for (const size of [{width:320,height:568},{width:393,height:744},{width:852,height:330}]) {
    await page.setViewportSize(size);
    await page.goto('/work/baku-raceflow/?lang=ru');
    await ready(page);
    await expect(page.locator('.k-control__menu-label')).toHaveText('Menu');
    await page.getByRole('button',{name:'Открыть K Control',exact:true}).click();
    const dialog = page.locator('#k-control-dialog');
    const picker = dialog.locator('.language-picker--menu');
    const close = dialog.locator('.k-control__close');
    const body = dialog.locator('.k-control__body');
    await expect(picker).toBeVisible();
    // Wait for the panel's own entrance animation, not its perpetual scroll cue.
    await dialog.evaluate(async el => { await Promise.all(el.getAnimations().map(animation => animation.finished)); });
    const positions = async () => Promise.all([picker.boundingBox(), close.boundingBox()]);
    const [pickerBefore, closeBefore] = await positions();
    expect(pickerBefore!.x + pickerBefore!.width).toBeLessThanOrEqual(closeBefore!.x + 1);
    expect(Math.abs(pickerBefore!.y - closeBefore!.y)).toBeLessThan(2);
    await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
    expect(await body.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
    const [pickerAfter, closeAfter] = await positions();
    for (const [before, after] of [[pickerBefore, pickerAfter], [closeBefore, closeAfter]]) {
      for (const key of ['x', 'y', 'width', 'height'] as const) {
        expect(Math.abs(before![key] - after![key])).toBeLessThan(1);
      }
    }
    await pick(page,'en',true);
    await activeLanguage(page,'en');
    await expect(dialog).toBeVisible();
    await expect(page.locator('.k-control__menu-label')).toHaveText('Menu');
    await close.click();
    await expect(dialog).toBeHidden();
  }
});

test('running exhibits retain selected route, pinned reading and open engineering note under translation', async({page, context})=>{
  test.setTimeout(100_000);
  await page.setViewportSize({width:1360,height:800});
  await page.goto('/#raceflow',{waitUntil:'domcontentloaded'});
  await ready(page);
  const radio = page.locator('#raceflow').getByRole('radio').nth(1);
  await radio.check();
  await expect(radio).toBeChecked();
  await page.getByRole('button',{name:'Open K Control',exact:true}).click();
  await page.locator('#k-control-dialog').getByRole('switch',{name:/Builder Mode/i}).click();
  await page.locator('#k-control-dialog').getByRole('button',{name:'Close K Control'}).click();
  const lens=page.locator('.builder-lens[data-scene=raceflow]');
  await lens.locator('.builder-lens__details').click();
  await lens.getByRole('button',{name:'Pin baseline'}).click();
  await expect(lens.locator('.builder-lens__pin')).toHaveAttribute('aria-pressed','true');
  await pick(page,'ru');
  await activeLanguage(page,'ru');
  await expect(page.getByRole('radio',{name:'По указателям',exact:true})).toBeChecked();
  // Clicking the navbar is an intentional outside click: the lens closes
  // its panel, but its pinned baseline and selected scenario must survive.
  await expect(lens.locator('.builder-lens__details')).toContainText('Закреплено');
  await lens.locator('.builder-lens__details').click();
  await expect(lens.getByRole('button',{name:'Снять закрепление'})).toHaveAttribute('aria-pressed','true');
  await expect(lens.locator('.builder-lens__panel')).toBeVisible();
  await lens.getByRole('button',{name:'Свернуть панель'}).click();
  await page.locator('#raceflow .project-build-trigger').click();
  const note=page.locator('#raceflow-build-details');
  await expect(note).toBeVisible();
  await expect(note).toContainText(/Как я это сделал/);
  const other=await context.newPage();
  await other.setViewportSize({width:1360,height:800});
  await other.goto('/work/nar-patisserie/');
  await activeLanguage(other,'ru');
  await pick(other,'en');
  await expect(note).toBeVisible();
  await expect(note).toContainText(/How I built it/i);
  await page.keyboard.press('Escape');
  await expect(note).toBeHidden();
  await expect(page.locator('#raceflow .project-build-trigger')).toBeFocused();
  await expect(radio).toBeChecked();
  await other.close();
});

test('switching language preserves shop quantity and favourite, plus tracker settings and delivery outcome', async ({page})=>{
  test.setTimeout(80000);
  await page.setViewportSize({width:1360,height:800});
  await page.goto('/?lang=ru#nar',{waitUntil:'domcontentloaded'});
  await ready(page);
  const shop=page.locator('.nar-world');
  await shop.locator('#nar-route-tab-2').click();
  await shop.getByRole('button',{name:'Добавить один торт',exact:true}).click();
  await shop.getByRole('button',{name:'Добавить шоколадный торт в избранное',exact:true}).click();
  await expect(shop.locator('output')).toHaveText('57,80 AZN');
  await pick(page,'en');
  await expect(shop.locator('output')).toHaveText('57.80 AZN');
  await expect(shop.locator('#nar-route-tab-2')).toHaveAttribute('aria-selected','true');
  await expect(shop.getByRole('button',{name:'Chocolate cake saved'})).toHaveAttribute('aria-pressed','true');
  const tracker=page.locator('#trendyol .signal-world');
  const target=tracker.getByRole('slider',{name:'Your target price'});
  await target.focus();
  await target.press('End');
  await expect(target).toHaveValue('1350');
  await tracker.locator('.signal-world__quiet').click();
  await tracker.getByRole('button',{name:'Check price',exact:true}).click();
  await expect(tracker).toHaveAttribute('data-outcome','released',{timeout:8000});
  await expect(tracker.getByRole('status')).toContainText('Your price is here.');
  await pick(page,'ru');
  await expect(tracker.getByRole('slider',{name:'Ваша целевая цена'})).toHaveValue('1350');
  await expect(tracker.locator('.signal-world__quiet')).toHaveAttribute('aria-pressed','false');
  await expect(tracker.getByRole('status')).toContainText('Цена достигла цели.');
  const result=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('portfolio:tracker-blaster:v1')!));
  expect(result).toMatchObject({status:'settled',outcome:'released',currentPrice:1099});
});

test('paired case captures change language without losing the selected photo or zoom', async ({page,context}) => {
  await page.setViewportSize({width:1360,height:800});
  await page.goto('/work/baku-raceflow/?lang=en');
  await ready(page);
  await expect(page.locator('.cover img')).toHaveAttribute('src','/media/field/raceflow.webp');
  await page.locator('.cover > button').click();
  const gallery=page.locator('.media-lightbox');
  await gallery.getByRole('button',{name:'Next',exact:true}).click();
  await expect(gallery.locator('.media-lightbox__footer')).toContainText('02 / 03');
  await gallery.getByRole('button',{name:'Zoom in',exact:true}).click();
  const other=await context.newPage();
  await other.setViewportSize({width:1360,height:800});
  await other.goto('/work/baku-raceflow/?lang=en');
  await ready(other);
  await pick(other,'ru');
  await activeLanguage(page,'ru');
  await expect(gallery.locator('.media-lightbox__frame[data-current=true] img')).toHaveAttribute('src','/media/case/raceflow/ru-nearest.webp');
  await expect(gallery.locator('output')).toHaveText('150%');
  await expect(gallery.locator('.media-lightbox__footer')).toContainText('02 / 03');
  await other.close();
  await page.goBack();
  await expect(gallery).toBeHidden();
  await page.goForward();
  await expect(gallery.locator('.media-lightbox__footer')).toContainText('02 / 03');
});

test('Blaster case opens with the title screen and shows six native captures', async ({page}) => {
  await page.goto('/work/blaster/?lang=ru');
  await ready(page);
  await expect(page.locator('.cover img')).toHaveAttribute('src','/riven-orbit/start-menu.webp');
  await page.locator('.cover > button').click();
  const gallery=page.locator('.media-lightbox');
  await expect(gallery.locator('.media-lightbox__footer')).toContainText('01 / 06');
  for(const frame of ['ship-selection','pincer','escort','carrier-corridor','carrier-core']){
    await gallery.getByRole('button',{name:'Далее',exact:true}).click();
    await expect(gallery.locator('.media-lightbox__frame[data-current=true] img')).toHaveAttribute('src',`/riven-orbit/${frame}.webp`);
  }
});

test('direct localized routes use localized metadata and preserve case history', async ({page}) => {
  await page.setViewportSize({width:1360,height:800});
  await page.goto('/work/nar-patisserie/?lang=en');
  await ready(page);
  await page.goto('/ru/work/baku-raceflow/');
  await ready(page);
  await activeLanguage(page,'ru');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kamilkerimov.com/ru/work/baku-raceflow/');
  await expect(page.locator('link[hreflang=en]')).toHaveAttribute('href','https://kamilkerimov.com/work/baku-raceflow/');
  await expect(page.locator('link[hreflang=ru]')).toHaveAttribute('href','https://kamilkerimov.com/ru/work/baku-raceflow/');
  await page.getByRole('link',{name:/Следующий проект/}).click();
  await expect(page).toHaveURL(/\/ru\/work\/abb-digital-documents\/$/);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kamilkerimov.com/ru/work/abb-digital-documents/');
  await pick(page,'en');
  await activeLanguage(page,'en');
  await expect(page).toHaveURL(/\/work\/abb-digital-documents\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/work\/baku-raceflow\/$/);
  await activeLanguage(page,'en');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kamilkerimov.com/work/baku-raceflow/');
});

test('language destinations are real links with button-equivalent keyboard behavior', async ({page}) => {
  await page.setViewportSize({width:1360,height:800});
  await page.goto('/work/shadowops/');
  await ready(page);
  const originTime = await page.evaluate(()=>performance.timeOrigin);
  const before = await page.evaluate(()=>history.length);
  const ru = picker(page).getByRole('button',{name:'Русский'});
  const en = picker(page).getByRole('button',{name:'English'});
  await expect(ru).toHaveAttribute('href','/ru/work/shadowops/');
  await expect(ru).toHaveAttribute('hreflang','ru');
  await expect(en).toHaveAttribute('href','/work/shadowops/');
  await expect(en).toHaveAttribute('hreflang','en');
  await ru.focus();
  await ru.press('Space');
  await activeLanguage(page,'ru');
  await expect(ru).toBeFocused();
  await expect(page).toHaveURL(/\/ru\/work\/shadowops\/$/);
  await expect(page).toHaveTitle(/ShadowOps AI.*автоматизация действий в браузере/);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kamilkerimov.com/ru/work/shadowops/');
  await en.focus();
  await en.press('Enter');
  await activeLanguage(page,'en');
  await expect(en).toBeFocused();
  await expect(page).toHaveURL(/\/work\/shadowops\/$/);
  expect(await page.evaluate(()=>performance.timeOrigin)).toBe(originTime);
  expect(await page.evaluate(()=>history.length)).toBe(before);
});
