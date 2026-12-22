import { expect, test } from '@playwright/test';

test('existing optics breathe without moving their anchors or redrawing the flight canvas', async ({page}) => {
  await page.goto('/#trendyol');
  await expect(page.locator('.site')).toHaveAttribute('aria-busy','false',{timeout:30_000});
  const flight=page.locator('.flight'), pin=flight.locator('.flight__pin');
  await flight.evaluate(el=>{
    const box=el.getBoundingClientRect(),h=el.querySelector('.flight__pin')!.clientHeight;
    scrollTo({top:scrollY+box.top+.5*(box.height-h),behavior:'instant'});
  });
  await expect(flight).toHaveAttribute('data-phase','depart');
  await expect(pin).toHaveAttribute('data-optics-live','');
  const port=pin.locator('[data-flight-lamp=port]'), core=port.locator('i');
  await expect(port).toBeVisible();
  const savedPose=await port.evaluate(el=>[el.getAttribute('style'),scrollY]);
  // Count calls in the two full-viewport buffers; native ship motion is
  // independent and is allowed to run on WebGL-capable devices.
  await page.evaluate(()=>{
    const proto=CanvasRenderingContext2D.prototype;
    const original=proto.clearRect;
    proto.clearRect=function(...args) {
      if(this.canvas.matches('.flight__stars,.flight__scenery')) this.canvas.dataset.sawIdlePaint='true';
      return original.call(this,...args);
    };
  });
  const neutral=await core.evaluate(el=>getComputedStyle(el).transform);
  await expect.poll(()=>core.evaluate(el=>getComputedStyle(el).transform)).not.toBe(neutral);
  expect(await port.evaluate(el=>[el.getAttribute('style'),scrollY])).toEqual(savedPose);
  await expect(flight.locator('[data-saw-idle-paint]')).toHaveCount(0);

  await page.getByRole('button',{name:'Open K Control'}).click();
  await expect(pin).not.toHaveAttribute('data-optics-live','');
  await expect(core).toHaveCSS('animation-play-state','paused');
  await page.getByRole('button',{name:'Close K Control'}).click();
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(flight).toHaveAttribute('data-phase','still');
  await expect(port).toBeHidden();
  await expect(core).toHaveCSS('animation-name','none');
});
