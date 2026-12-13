import {
  CubeUVReflectionMapping, DataTexture, HalfFloatType, LinearFilter, LinearSRGBColorSpace,
  PMREMGenerator, RGBAFormat, type WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import lightUrl from '../../assets/thread-light.bin?url';

const width = 768;
const height = 1024;
const count = width * height;
let sharedPixels: Uint16Array | undefined;
let preparation: Promise<void> | undefined;

async function unpackLight() {
  if (typeof DecompressionStream === 'undefined') return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(lightUrl, { signal: controller.signal });
    if (!response.ok || !response.body) return;
    const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    if (bytes.length !== count * 2) return;

    // scripts/bake-thread.mjs verifies that all three RGB channels match.
    // Reconstruct the original binary16 words directly, without quantization.
    const pixels = new Uint16Array(count * 4);
    let value = 0;
    for (let i = 0; i < count; i++) {
      value = (value + bytes[i]! + (bytes[count + i]! << 8)) & 0xffff;
      pixels[i * 4] = pixels[i * 4 + 1] = pixels[i * 4 + 2] = value;
      pixels[i * 4 + 3] = 0x3c00; // 1.0 in binary16
    }
    sharedPixels = pixels;
  } catch {
    // Missing asset, interrupted request or unsupported gzip. Use the live room below.
  } finally {
    clearTimeout(timeout);
  }
}

export function prepareThreadLight() {
  return preparation ??= unpackLight();
}

export function createThreadLight(renderer: WebGLRenderer) {
  if (sharedPixels) {
    // One decoded array, with a separately disposable texture for each WebGL context.
    const texture = new DataTexture(sharedPixels, width, height, RGBAFormat, HalfFloatType);
    texture.mapping = CubeUVReflectionMapping;
    texture.minFilter = texture.magFilter = LinearFilter;
    texture.colorSpace = LinearSRGBColorSpace;
    texture.needsUpdate = true;
    return { texture, dispose: () => texture.dispose() };
  }

  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  try {
    return pmrem.fromScene(room, 0.04);
  } finally {
    room.dispose();
    pmrem.dispose();
  }
}
