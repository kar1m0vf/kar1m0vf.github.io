import { createHash } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { lightHeight, lightWidth } from '../src/components/thread/lightPixels';

/** Keep the checked-in bake untouched. Both dev and production serve the
 * same content-addressed, lossless prediction stream. */
export function packThreadLight(source: Uint8Array) {
  const count = lightWidth * lightHeight;
  const bytes = gunzipSync(source);
  if (bytes.length !== count * 2) throw new Error('Unexpected baked lighting dimensions');
  const word = (i: number) => bytes[i]! | (bytes[count + i]! << 8);
  const residuals = new Uint8Array(bytes.length);
  for (let i = 0; i < count; i++) {
    const delta = word(i) - (i < lightWidth ? 0 : word(i - lightWidth));
    const signed = (delta << 16) >> 16;
    const code = (signed << 1) ^ (signed >> 15);
    residuals[i] = code;
    residuals[count + i] = code >> 8;
  }
  const data = gzipSync(residuals, { level: 9 });
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 12);
  return { data, fileName: 'assets/thread-light-' + hash + '.bin' };
}
