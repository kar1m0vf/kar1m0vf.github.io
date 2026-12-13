import { PerspectiveCamera, Scene, Vector2, type WebGLRenderer } from 'three';
import { expect, it } from 'vitest';
import { createThreadComposer } from '../../src/components/thread/threadRenderer';

it('keeps scene resolution and all five bloom levels while avoiding unused framebuffers', () => {
  const renderer = {
    getPixelRatio: () => 1.5,
    getSize: (size: Vector2) => size.set(1280, 720),
  } as WebGLRenderer;
  const { composer, bloom, output } = createThreadComposer(renderer, new Scene(), new PerspectiveCamera());
  try {
    const sceneBuffer = composer.readBuffer;
    expect([sceneBuffer.width, sceneBuffer.height]).toEqual([1920, 1080]);
    expect(sceneBuffer.depthBuffer).toBe(true);
    expect(composer.passes.at(-1)).toBe(output);
    expect(composer.passes.every(pass => !pass.needsSwap)).toBe(true);
    expect(bloom.renderTargetsHorizontal).toHaveLength(5);
    expect(bloom.renderTargetsVertical).toHaveLength(5);
    const mips = [bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical];
    expect(mips.every(target => !target.depthBuffer)).toBe(true);
    composer.setSize(390, 844);
    expect([sceneBuffer.width, sceneBuffer.height]).toEqual([585, 1266]);
    expect(mips.every(target => !target.depthBuffer)).toBe(true);
  } finally {
    output.dispose();
    bloom.dispose();
    composer.dispose();
  }
});
