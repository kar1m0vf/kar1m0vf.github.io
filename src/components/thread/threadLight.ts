import {
  CubeUVReflectionMapping, DataTexture, HalfFloatType, LinearFilter, LinearSRGBColorSpace,
  PMREMGenerator, RGBAFormat, type WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { decodeLightPixels, lightWidth as width, lightHeight as height } from './lightPixels';

let sharedPixels: Uint16Array | undefined;
let preparation: Promise<void> | undefined;

async function unpackLight() {
  const lightUrl = document.querySelector<HTMLLinkElement>('link[data-thread-light]')?.href;
  if (!lightUrl || typeof DecompressionStream === 'undefined') return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(lightUrl, { signal: controller.signal });
    if (!response.ok || !response.body) return;
    const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    sharedPixels = decodeLightPixels(bytes);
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
