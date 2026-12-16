import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { packThreadLight } from '../../scripts/packThreadLight';
import { decodeLightPixels, lightHeight, lightWidth } from '../../src/components/thread/lightPixels';

test('lighting transfer reproduces every baked binary16 channel bit for bit', () => {
  const source = readFileSync('src/assets/thread-light.bin');
  const packed = packThreadLight(source);
  expect(packed.data.length).toBeLessThan(source.length);
  const pixels = decodeLightPixels(gunzipSync(packed.data));
  const original = gunzipSync(source);
  const count = lightWidth * lightHeight;
  expect(pixels).toHaveLength(count * 4);
  let value = 0;
  for (let i = 0; i < count; i++) {
    value = (value + original[i]! + (original[count + i]! << 8)) & 0xffff;
    if (pixels[i * 4] !== value || pixels[i * 4 + 1] !== value ||
        pixels[i * 4 + 2] !== value || pixels[i * 4 + 3] !== 0x3c00) {
      throw new Error('Lighting mismatch at pixel ' + i);
    }
  }
});
