import type { MiniBlasterAssets } from './types';

const assetSources = {
  boss: '/media/blaster/mini/boss.webp',
  drone: '/media/blaster/mini/drone.webp',
  effects: '/media/blaster/mini/effects.webp',
  player: '/media/blaster/mini/player.webp',
} as const;

async function loadImage(source: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.decoding = 'async';
  image.src = source;
  try {
    await image.decode();
  } catch {
    throw new Error(`Unable to load Mini Blaster asset: ${source}`);
  }
  return image;
}

let preparedAssets: Promise<MiniBlasterAssets> | undefined;

async function prepareAssets(): Promise<MiniBlasterAssets> {
  // Even if one sprite fails, let the other requests settle before a retry.
  const results = await Promise.allSettled([
    loadImage(assetSources.boss),
    loadImage(assetSources.drone),
    loadImage(assetSources.effects),
    loadImage(assetSources.player),
  ]);

  const unwrap = (result: PromiseSettledResult<HTMLImageElement>) => {
    if (result.status === 'rejected') throw result.reason;
    return result.value;
  };
  return { boss: unwrap(results[0]), drone: unwrap(results[1]), effects: unwrap(results[2]), player: unwrap(results[3]) };
}

/** Keep decoded sprites from the preview through every game restart. Aborting
 * one consumer must not cancel the resource another mounted consumer awaits. */
export function loadMiniBlasterAssets(signal?: AbortSignal): Promise<MiniBlasterAssets> {
  if (signal?.aborted) return Promise.reject(new DOMException('Asset loading aborted.', 'AbortError'));
  const assets = preparedAssets ??= prepareAssets().catch(error => {
    preparedAssets = undefined;
    throw error;
  });
  if (!signal) return assets;
  return new Promise((resolve, reject) => {
    const abort = () => reject(new DOMException('Asset loading aborted.', 'AbortError'));
    signal.addEventListener('abort', abort, { once: true });
    void assets.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}
