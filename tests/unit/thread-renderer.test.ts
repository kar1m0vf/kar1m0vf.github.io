import { PerspectiveCamera, RedFormat, RGBAFormat, Scene, Vector2, type WebGLRenderer } from 'three';
import { expect, it } from 'vitest';
import { createThreadComposer, pairedKernel } from '../../src/components/thread/threadRenderer';

it.each([true, false])('retains resolution and five glow levels with float support = %s', singleChannel => {
  const renderer = {
    extensions: { has: () => singleChannel },
    getPixelRatio: () => 1.5,
    getSize: (size: Vector2) => size.set(1280, 720),
  } as WebGLRenderer;
  const { composer, bloom, output } = createThreadComposer(renderer, new Scene(), new PerspectiveCamera());
  try {
    const sceneBuffer = composer.readBuffer;
    expect([sceneBuffer.width, sceneBuffer.height]).toEqual([1920, 1080]);
    expect(sceneBuffer.depthBuffer).toBe(true);
    expect(composer.passes.at(-1)).toBe(output);
    expect(bloom.blendMaterial.visible).toBe(false);
    expect(output.uniforms.bloomTexture!.value).toBe(bloom.renderTargetsHorizontal[0]!.texture);
    expect(output.material.fragmentShader).toContain(singleChannel
      ? 'gl_FragColor += vec4(texture2D(bloomTexture, vUv).r)'
      : 'gl_FragColor += texture2D(bloomTexture, vUv)');
    expect(bloom.separableBlurMaterials[0]!.fragmentShader.match(/texture2D\(/g)).toHaveLength(6);
    expect(composer.passes.every(pass => !pass.needsSwap)).toBe(true);
    expect(bloom.renderTargetsHorizontal).toHaveLength(5);
    expect(bloom.renderTargetsVertical).toHaveLength(5);
    const mips = [bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical];
    expect(sceneBuffer.texture.format).toBe(RGBAFormat);
    expect(mips.every(target => target.texture.format === (singleChannel ? RedFormat : RGBAFormat))).toBe(true);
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

it('reconstructs every original Gaussian coefficient from the paired texel reads', () => {
  for (const weights of [[.2, .17, .12, .07, .027, .009], [.4, .25, .05]]) {
    const restored = weights.map(() => 0);
    for (const pair of pairedKernel(weights)) {
      const i = Math.floor(pair.offset);
      const f = pair.offset - i;
      restored[i]! += (1 - f) * pair.weight * (i === 0 ? 2 : 1);
      if (f) restored[i + 1]! += f * pair.weight;
    }
    weights.forEach((value, i) => expect(restored[i]).toBeCloseTo(value, 10));
  }
});
