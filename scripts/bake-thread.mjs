// Rebuild with node scripts/bake-thread.mjs after a Three.js lighting change.
// This runs entirely offline using the browser installed by npm run playwright:install.
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.playwright-browsers');
const { chromium } = await import('playwright');
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { WebGLRenderer, PMREMGenerator } from 'three';
      import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
      window.bake = () => {
        const renderer = new WebGLRenderer({ alpha: true, antialias: false, depth: false });
        renderer.setClearColor(0x050709, 0);
        renderer.toneMappingExposure = 1.05;
        const target = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04);
        if (target.width !== 768 || target.height !== 1024) throw Error('Unexpected PMREM layout');
        const pixels = new Uint16Array(target.width * target.height * 4);
        renderer.readRenderTargetPixels(target, 0, 0, target.width, target.height, pixels);
        if (renderer.getContext().getError()) throw Error('Half-float readback failed');
        const n = pixels.length / 4;
        const bytes = new Uint8Array(n * 2);
        let previous = 0;
        for (let i = 0; i < n; i++) {
          const value = pixels[4*i];
          if (value !== pixels[4*i+1] || value !== pixels[4*i+2]) throw Error('Expected grayscale lighting');
          // Store differences of adjacent binary16 words, with high and low
          // bytes in separate planes. This is lossless even for subnormals.
          const delta = value - previous;
          bytes[i] = delta;
          bytes[n+i] = delta >> 8;
          previous = value;
        }
        if (!bytes.some(Boolean)) throw Error('Empty PMREM');
        let encoded = '';
        for (let i = 0; i < bytes.length; i += 16384) {
          encoded += String.fromCharCode(...bytes.subarray(i, i + 16384));
        }
        return btoa(encoded);
      };
    `,
  },
  bundle: true, write: false, format: 'iife',
});

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: outputFiles[0].text });
  const bytes = Buffer.from(await page.evaluate(() => window.bake()), 'base64');
  const data = gzipSync(bytes, { level: 9 });
  await writeFile(new URL('../src/assets/thread-light.bin', import.meta.url), data);
  console.log('Baked 768 × 1024 CubeUV lighting.', data.length, 'bytes');
} finally {
  await browser.close();
}
