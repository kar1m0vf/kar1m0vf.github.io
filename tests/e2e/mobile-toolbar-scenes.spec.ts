import { expect, test, type Page } from '@playwright/test';

test.use({ isMobile: true, hasTouch: true, viewport: { width: 393, height: 720 } });
const paint = (page: Page) => page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));

for (const fallback of [false, true]) {
  test('address-bar motion preserves the camera, scroll anchors and contact controls' + (fallback ? ' (no WebGL)' : ''), async ({ page, browserName }, info) => {
    test.skip(browserName !== 'chromium' || info.project.name !== 'chromium-mobile', 'CDP mobile viewport metrics');
    test.setTimeout(100_000);
    if (fallback) await page.addInitScript(() => {
      const context = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        return /webgl/i.test(type) ? null : Reflect.apply(context, this, [type, ...args]);
      } as typeof context;
    });
    const client = await page.context().newCDPSession(page);
    // Unlike setViewportSize alone (a real window resize), keep 100svh at
    // 720px while the dynamic exposed height varies with simulated chrome.
    let lastHeight = 720;
    const chromeHeight = async (height: number) => {
      const metrics = () => client.send('Emulation.setDeviceMetricsOverride',{width:393,height,screenWidth:393,screenHeight:852,deviceScaleFactor:2,mobile:true,
        screenOrientation:{type:'portraitPrimary',angle:0}});
      const inset = () => client.send('Emulation.setSmallViewportHeightDifferenceOverride',{difference:height-720});
      // CDP changes these two fields separately. Never fabricate a transient
      // *smaller* 100svh in between: at scroll-end Chromium would clamp to a
      // whole document that never exists when real browser controls move.
      if (height < lastHeight) { await inset(); await metrics(); }
      else { await metrics(); await inset(); }
      lastHeight = height;
      await paint(page);
    };
    await chromeHeight(720);
    await page.goto('/#trendyol');
    await expect(page.locator('.site')).toHaveAttribute('aria-busy','false',{timeout:40_000});
    await expect(page.locator('.continuous-story')).toHaveAttribute('data-renderer', fallback ? 'fallback' : 'ready');
    await page.locator('.flight').evaluate(el => {
      const h = el.querySelector('.flight__pin')!.getBoundingClientRect().height;
      scrollTo({top:scrollY + el.getBoundingClientRect().top + (el.clientHeight-h)*.3, behavior:'instant'});
    });
    await expect(page.locator('.flight')).toHaveAttribute('data-phase','reply');
    const bounds = () => page.evaluate(() => {
      const h = (s:string) => Math.round(document.querySelector(s)!.getBoundingClientRect().height);
      const top = (s:string) => Math.round(document.querySelector(s)!.getBoundingClientRect().top + scrollY);
      return { anchor:top('.flight'), gate:top('#blaster-passage'), travel:h('.flight') - h('.flight__pin'),
        pin:h('.flight__pin'), passage:h('.thread-passage__sticky'), middle:h('.continuity-canvas') };
    });
    const stable = await bounds();
    expect(stable.pin).toBe(720);
    for (const height of [739,741,780,781,828,720]) {
      await chromeHeight(height);
      expect(await page.evaluate(() => innerHeight)).toBe(height);
      const b = await bounds();
      // Preserve native *travel*, not a smaller picture. As the actual
      // viewport opens, every immersive surface must fill the extra glass.
      expect(Math.abs(b.travel-stable.travel)).toBeLessThan(2);
      expect(Math.abs(b.anchor-stable.anchor)).toBeLessThan(2);
      expect(Math.abs(b.gate-stable.gate)).toBeLessThan(2);
      await expect(page.locator('.lab-sequence')).toHaveAttribute('data-lab-density','short');
      for (const current of [b.pin,b.middle]) expect(Math.abs(current-height)).toBeLessThan(2);
      if (!fallback) expect(Math.abs(b.passage-height)).toBeLessThan(2);
      await expect(page.locator('.flight')).toHaveAttribute('data-phase','reply');
    }
    // A visitor scrolling all the way down, not scrollIntoView (the latter
    // deliberately leaves room for the site's ~93px sticky header).
    await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
    await expect(page.locator('#contact .thread-sculpture')).toHaveAttribute('data-renderer',fallback ? 'fallback' : 'ready',{timeout:25_000});
    await paint(page);
    const mutations = await page.evaluateHandle(() => {
      const audit = { count:0 };
      const watch = new MutationObserver(list=>audit.count+=list.length);
      const canvas = document.querySelector('#contact canvas[data-model="lancer"]');
      if (canvas) watch.observe(canvas,{attributes:true,attributeFilter:['width','height']});
      return {audit,watch};
    });
    for (const height of [828,720]) {
      await chromeHeight(height);
      // A real touch gesture continues scrolling as the bar changes. CDP
      // applies its two overrides separately and can move the browser's own
      // scroll anchor in between. Check the document constraint separately:
      // the end stays at exactly the same *document position*, with no gap,
      // then finish the gesture to verify the actual controls on that edge.
      expect(Math.abs(await page.locator('#contact').evaluate(el=>
        el.getBoundingClientRect().top + scrollY - (document.documentElement.scrollHeight - innerHeight)))).toBeLessThan(2);
      await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
      await paint(page);
      await expect(page.getByRole('link',{name:'Email Kamil Kerimov'})).toBeInViewport({ratio:.99});
      await expect(page.locator('.letter-foot a').last()).toBeInViewport({ratio:.99});
      expect(Math.abs(await page.locator('#contact').evaluate(el=>el.getBoundingClientRect().bottom)-height)).toBeLessThan(2);
      const bottomGap = await page.locator('.letter-foot').evaluate(el=>innerHeight-el.getBoundingClientRect().bottom);
      expect(bottomGap).toBeGreaterThanOrEqual(-1);
      expect(bottomGap).toBeLessThanOrEqual(16);
    }
    expect(await mutations.evaluate(({audit,watch})=>{watch.disconnect();return audit.count;})).toBe(0);
    await mutations.dispose();
    // A real rotation, unlike browser chrome, must recompose the Lancer and
    // keep the same chapter and its last control reachable without another scroll.
    await Promise.all([
      client.send('Emulation.setDeviceMetricsOverride',{width:667,height:320,screenWidth:667,screenHeight:393,deviceScaleFactor:2,mobile:true,
        screenOrientation:{type:'landscapePrimary',angle:90}}),
      client.send('Emulation.setSmallViewportHeightDifferenceOverride',{difference:0}),
    ]);
    await expect.poll(()=>page.locator('#contact').evaluate(el=>Math.abs(el.getBoundingClientRect().bottom-innerHeight))).toBeLessThan(2);
    await expect(page.locator('.letter-foot a').last()).toBeInViewport({ratio:.99});
  });
}
