import { expect, test } from '@playwright/test';

test('a stopped gate moves existing metal without repainting the field or advancing its camera', async ({page})=>{
  await page.goto('/#trendyol');
  await expect(page.locator('.site')).toHaveAttribute('aria-busy','false',{timeout:45_000});
  const gate=page.locator('#blaster-passage'), layer=gate.locator('.riven-passage__struts');
  const park=(p:number)=>gate.evaluate((el,p)=>{
    const box=el.getBoundingClientRect(), stage=el.querySelector('.riven-passage__stage')!;
    window.scrollTo({top:scrollY+box.top+p*(box.height-stage.getBoundingClientRect().height),behavior:'instant'});
  },p);
  await park(.55);
  await expect(layer).toBeVisible();
  const objects=layer.locator('[data-strut]:not([hidden])');
  const count=await objects.count();
  expect(count).toBeGreaterThan(0); expect(count).toBeLessThanOrEqual(35);
  const fragment=objects.first().locator('.riven-passage__strut-air');
  const read=()=>fragment.evaluate(el=>getComputedStyle(el).transform);
  const camera=await gate.getAttribute('data-riven-progress'), pose=await read();
  const field=gate.locator('.riven-passage__field');
  const pixels=()=>field.evaluate(el=>(el as HTMLCanvasElement).toDataURL());
  const frame=await pixels();
  await expect.poll(read).not.toBe(pose);
  expect(await gate.getAttribute('data-riven-progress')).toBe(camera);
  expect(await pixels()).toBe(frame);
  // The moving cutouts and their native paint must not be shown together,
  // even when the visitor nudges the camera by just one document pixel.
  const hiddenWhileMoving=await layer.evaluate(async el=>{
    const frames=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
    for(const step of [1,1,-1,-1]) {
      window.scrollBy({top:step,behavior:'instant'}); await frames(); await frames();
      if(!el.hidden)return false;
    }
    return true;
  });
  expect(hiddenWhileMoving).toBe(true);
  await expect(layer).toBeVisible(); expect(await objects.count()).toBe(count);
  await page.evaluate(()=>{
    document.body.classList.add('k-control-open'); dispatchEvent(new Event('portfolio:control-overlay'));
  });
  await expect(gate).not.toHaveAttribute('data-riven-ambient','');
  const paused=await read(); await page.waitForTimeout(180);
  expect(await read()).toBe(paused);
  await page.evaluate(()=>{
    document.body.classList.remove('k-control-open'); dispatchEvent(new Event('portfolio:control-overlay'));
  });
  await expect.poll(read).not.toBe(paused);
  await park(.98);
  await expect(layer).toBeHidden();
  await expect.poll(()=>gate.locator('canvas').evaluateAll(els=>els.reduce((a,e)=>a+(e as HTMLCanvasElement).width,0))).toBe(0);
});
