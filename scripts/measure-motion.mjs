// Run against a built preview, e.g. npm run perf:motion -- http://127.0.0.1:4182/
// Uses the installed Chrome. Software rendering is useful for functional tests
// but cannot predict how these scenes run on a visitor's graphics hardware.
import { chromium } from '@playwright/test';

const url = process.argv[2] ?? 'http://127.0.0.1:4173/';
const browser = await chromium.launch({
  channel: 'chrome',
  args: process.platform === 'win32' ? ['--enable-gpu', '--use-angle=d3d11'] : ['--enable-gpu'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.25 });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.site[aria-busy=false]', { timeout: 45000 });
  const gpu = await page.evaluate(() => {
    const scenes = Array.from(document.querySelectorAll('[data-renderer]'));
    if (scenes.length !== 3 || scenes.some(scene => scene.dataset.renderer !== 'ready')) {
      throw new Error('All three WebGL scenes must be active to measure motion.');
    }
    const gl = document.querySelector('#top canvas').getContext('webgl2');
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    return debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'GPU name unavailable';
  });
  console.log(url, gpu, '1920 × 1080');
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) throw new Error('Software renderer detected');

  const results = await page.evaluate(async () => {
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const box = id => document.getElementById(id).getBoundingClientRect();
    const top = id => box(id).top + scrollY;
    const work = top('work');
    const tunnel = top('connections');
    const lab = top('raceflow');
    const contact = top('contact');
    const route = [
      ['Monogram', 0],
      ['Monogram + gallery', work - innerHeight * .45],
      ['Gallery', work],
      ['Biography', top('journey')],
      ['Tunnel entrance', tunnel],
      ['Inside tunnel', tunnel + (box('connections').height - innerHeight) * .42],
      ['ABB', top('abb')],
      ['Contact', contact],
      ['Scroll to tunnel', 0, tunnel],
      ['Fly through tunnel', tunnel, lab],
      ['Scroll through demos', lab, contact],
    ];
    const samples = [];
    for (const [scene, from, to] of route) {
      scrollTo(0, from);
      window.dispatchEvent(new Event('portfolio:scene-jump'));
      await new Promise(resolve => setTimeout(resolve, 440));
      await frame();
      await frame();
      const start = await frame();
      let last = start;
      const duration = to === undefined ? 1450 : 3200;
      const times = [];
      do {
        if (to !== undefined) scrollTo(0, from + (to - from) * (last - start) / duration);
        const time = await frame();
        times.push(time - last);
        last = time;
      } while (last - start < duration);
      times.sort((a, b) => a - b);
      samples.push({
        scene, fps: Math.round(times.length * 1000 / (last - start)),
        'p95 ms': +times[Math.floor((times.length - 1) * .95)].toFixed(1),
        'over 25.1 ms': times.filter(t => t > 25.1).length,
        frames: times.length,
      });
    }
    return samples;
  });
  console.table(results);
} finally {
  await browser.close();
}
