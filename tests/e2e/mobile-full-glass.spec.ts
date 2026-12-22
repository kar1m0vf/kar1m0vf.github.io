import { expect, test } from '@playwright/test';

test.use({ isMobile: true, hasTouch: true, viewport: {width:667,height:240} });
test('landscape browser controls reveal real spiral pixels without resizing its GPU buffers', async ({page,browserName},info) => {
  test.skip(browserName !== 'chromium' || info.project.name !== 'chromium-mobile','CDP mobile geometry');
  test.setTimeout(100_000);
  const client = await page.context().newCDPSession(page);
  const toolbar = async (h:number) => {
    await Promise.all([
      client.send('Emulation.setSmallViewportHeightDifferenceOverride',{difference:h-240}),
      client.send('Emulation.setDeviceMetricsOverride',{width:667,height:h,screenWidth:667,screenHeight:320,deviceScaleFactor:1.5,mobile:true,
        screenOrientation:{type:'landscapePrimary',angle:90}}),
    ]);
    await page.evaluate(()=>new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  };
  await toolbar(240);
  await page.goto('/#connections');
  await expect(page.locator('.site-loader')).toHaveCount(0,{timeout:40_000});
  const canvas = page.locator('.continuity-canvas canvas');
  await expect(page.locator('.continuous-story')).toHaveAttribute('data-renderer','ready');
  const travel = await page.locator('#connections').evaluate(el=>{
    const d = el.getBoundingClientRect().height - innerHeight;
    scrollTo({top:scrollY+el.getBoundingClientRect().top+.45*d,behavior:'instant'});
    dispatchEvent(new Event('portfolio:scene-jump')); return d;
  });
  await expect(canvas).toHaveAttribute('data-phase','through');
  await expect(canvas).toHaveCSS('opacity','1');
  const audit = await canvas.evaluateHandle(el=>{
    const c=el as HTMLCanvasElement;
    const result={resets:0};
    const observer=new MutationObserver(r=>result.resets+=r.length);
    observer.observe(c,{attributes:true,attributeFilter:['height','width']});
    return {result,observer};
  });
  for (const h of [240,260,280,300,320,300,280,260,240]) {
    await toolbar(h);
    const shot = await canvas.evaluate(el=>{
      const c=el as HTMLCanvasElement, host=c.parentElement!, section=document.getElementById('connections')!;
      const pin = section.querySelector('.thread-passage__sticky')!.getBoundingClientRect();
      const box=host.getBoundingClientRect(), image=c.getBoundingClientRect();
      return { width:box.width,top:box.top,bottom:box.bottom,pinned:pin.height,
        travel:section.getBoundingClientRect().height-pin.height,
        drawn:Math.min(image.bottom,box.bottom), pixelRatio:c.height / image.height,
        valid:c.width>250 && c.height>250, progress:-section.getBoundingClientRect().top/(section.getBoundingClientRect().height-pin.height) };
    });
    expect(shot.valid).toBe(true);
    expect(Math.abs(shot.width-667)).toBeLessThan(2);
    expect(Math.abs(shot.pinned-h)).toBeLessThan(2);
    expect(Math.abs(shot.travel-travel)).toBeLessThan(2);
    expect(Math.abs(shot.top)).toBeLessThan(2);
    expect(Math.abs(shot.bottom-h)).toBeLessThan(2);
    expect(Math.abs(shot.drawn-h)).toBeLessThan(2);
    expect(shot.pixelRatio).toBeGreaterThanOrEqual(1.24);
    expect(shot.progress).toBeCloseTo(.45,1);
    await expect(canvas).toHaveAttribute('data-phase','through');
  }
  expect(await audit.evaluate(({observer,result})=>{observer.disconnect();return result.resets;})).toBe(0);
  await audit.dispose();
});

test('returning past the cover and the arcade keeps the next content in place without native scroll anchoring', async ({page,browserName},info) => {
  test.skip(browserName !== 'chromium' || info.project.name !== 'chromium-mobile','CDP mobile geometry');
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type:string,...args:unknown[]){
      return /webgl/i.test(type) ? null : Reflect.apply(original,this,[type,...args]);
    } as typeof original;
  });
  const c=await page.context().newCDPSession(page);
  const toolbar=async(h:number)=>{
    await Promise.all([c.send('Emulation.setSmallViewportHeightDifferenceOverride',{difference:h-744}),
      c.send('Emulation.setDeviceMetricsOverride',{width:393,height:h,screenWidth:393,screenHeight:852,deviceScaleFactor:2,mobile:true,
        screenOrientation:{type:'portraitPrimary',angle:0}})]);
    await page.evaluate(()=>new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  };
  await toolbar(744);
  await page.goto('/#top');
  await expect(page.locator('.site-loader')).toHaveCount(0,{timeout:45_000});
  await page.addStyleTag({content:'html,body,*{overflow-anchor:none!important}'});
  const y=(s:string)=>page.locator(s).evaluate(e=>e.getBoundingClientRect().top);
  await page.locator('#work').evaluate(e=>scrollTo({top:scrollY+e.getBoundingClientRect().top+5,behavior:'instant'}));
  await expect.poll(()=>page.locator('#top').evaluate(e=>(e as HTMLElement).style.getPropertyValue('--entry-vh')!=='')).toBe(true);
  const workY=await y('#work');
  await toolbar(828);
  expect(Math.abs(await y('#work')-workY)).toBeLessThan(2);
  await page.evaluate(()=>scrollBy({top:-13,behavior:'instant'}));
  await expect.poll(()=>page.locator('#top').evaluate(e=>(e as HTMLElement).style.getPropertyValue('--entry-vh')==='')).toBe(true);
  expect(Math.abs(await y('#work')-(workY+13))).toBeLessThan(2);
  // Go to the true document end. Arcade's bottom can be exactly zero,
  // which IntersectionObserver can report as an edge-only intersection.
  await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
  await expect.poll(async()=>Math.abs(await y('#contact'))).toBeLessThan(2);
  const contactY=await y('#contact');
  await toolbar(744);
  expect(Math.abs(await y('#contact')-contactY)).toBeLessThan(2);
  await page.evaluate(()=>scrollBy({top:-13,behavior:'instant'}));
  await expect.poll(async()=>Math.abs(await y('#contact')-(contactY+13))).toBeLessThan(2);
});

test('turning the phone keeps the current Vanguard shot, not a percentage of the whole game chapter', async ({page},info) => {
  test.skip(info.project.name !== 'chromium-mobile','mobile axis change');
  test.setTimeout(60_000);
  await page.setViewportSize({width:393,height:720});
  await page.goto('/#trendyol');
  await expect(page.locator('.site')).toHaveAttribute('aria-busy','false',{timeout:45_000});
  await page.evaluate(()=>document.fonts.ready);
  const flight=page.locator('#blaster .flight');
  const at=(p:number)=>flight.evaluate((el,p)=>{
    const host=el.getBoundingClientRect(),pin=el.querySelector('.flight__pin')!.getBoundingClientRect();
    scrollTo({top:scrollY+host.top+p*(host.height-pin.height),behavior:'instant'});
  },p);
  const position=()=>flight.evaluate(el=>{
    const host=el.getBoundingClientRect(),pin=el.querySelector('.flight__pin')!.getBoundingClientRect();
    return -host.top/(host.height-pin.height);
  });
  await at(.28);
  await expect(flight).toHaveAttribute('data-phase','reply');
  const initial=await position();
  for(const [width,height] of [[852,330],[393,810]]){
    await page.setViewportSize({width,height});
    await expect.poll(async()=>Math.abs(await position()-initial)).toBeLessThan(.005);
    // The deferred iOS settle correction must agree with the first frame.
    await page.waitForTimeout(825);
    expect(Math.abs(await position()-initial)).toBeLessThan(.005);
    await expect(flight).toHaveAttribute('data-phase','reply');
  }
  // Actual user input must still cancel any outstanding orientation work.
  await page.setViewportSize({width:852,height:330});
  await expect.poll(async()=>Math.abs(await position()-initial)).toBeLessThan(.005);
  await page.evaluate(()=>window.dispatchEvent(new Event('touchstart')));
  await at(.64);
  await page.waitForTimeout(825);
  expect(Math.abs(await position()-.64)).toBeLessThan(.005);
});
