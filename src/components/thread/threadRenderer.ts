import { RedFormat, Vector2, WebGLRenderer, type Camera, type Scene } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function createThreadRenderer(canvas: HTMLCanvasElement, direct = false) {
  try {
    // Only the full-screen output triangle reaches the canvas. Depth and
    // multisampling for the glass are handled by the offscreen render targets.
    const context = canvas.getContext('webgl2', {
      alpha: true, depth: direct, antialias: false, powerPreference: direct ? 'low-power' : 'high-performance',
    });
    if (!context) return null;
    const renderer = new WebGLRenderer({ canvas, context, alpha: true });
    renderer.setClearColor(0x050709, 0);
    renderer.toneMappingExposure = 1.05;
    return renderer;
  } catch { return null; }
}

// Two adjacent texels can be sampled with a single bilinear lookup at their
// weighted midpoint. This only works on the first mip, where the source and
// destination have exactly the same dimensions in both directions.
export function pairedKernel(weights: readonly number[]) {
  const pairs: { offset: number; weight: number }[] = [];
  for (let i = 0; i < weights.length; i += 2) {
    // Both sides of the symmetric filter share its centre sample.
    const left = weights[i]! * (i === 0 ? .5 : 1);
    const right = weights[i + 1] ?? 0;
    pairs.push({ offset: i + right / (left + right), weight: left + right });
  }
  return pairs;
}

function streamlineBloom(bloom: UnrealBloomPass, output: OutputPass, singleChannel: boolean) {
  const first = bloom.separableBlurMaterials[0]!;
  const coefficients: number[] = first.uniforms.gaussianCoefficients?.value;
  if (Array.isArray(coefficients) && coefficients.length) {
    const samples = pairedKernel(coefficients).map(({ offset, weight }) =>
      `sum += (texture2D(colorTexture, vUv + axis * ${offset.toFixed(9)}).rgb
             + texture2D(colorTexture, vUv - axis * ${offset.toFixed(9)}).rgb) * ${weight.toFixed(9)};`);
    first.fragmentShader = `
      varying vec2 vUv;
      uniform sampler2D colorTexture;
      uniform vec2 invSize;
      uniform vec2 direction;
      void main() {
        vec2 axis = invSize * direction;
        vec3 sum = vec3(0.);
        ${samples.join('\n')}
        gl_FragColor = vec4(sum, 1.);
      }`;
  }

  // The bloom texture is premultiplied and uses ONE + ONE. Add it in linear
  // space just before the display transform, saving a full HDR read/write.
  // If Three changes its output shader, keep the original blend pass.
  const input = 'gl_FragColor = texture2D( tDiffuse, vUv );';
  const shader = output.material.fragmentShader;
  if (shader.includes(input) && bloom.blendMaterial.premultipliedAlpha) {
    // Every light, finish and reflection in these scenes is monochrome.
    // The five blur levels therefore have identical RGB, and Three sets
    // bloom alpha to max(R,G,B). A single half-float stores all four values.
    if (singleChannel) {
      for (const target of [bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical]) {
        target.texture.format = RedFormat;
      }
    }
    const sample = singleChannel ? 'vec4(texture2D(bloomTexture, vUv).r)' : 'texture2D(bloomTexture, vUv)';
    output.uniforms.bloomTexture = { value: bloom.renderTargetsHorizontal[0]!.texture };
    output.material.fragmentShader = 'uniform highp sampler2D bloomTexture;\n' +
      shader.replace(input, input + '\n gl_FragColor += ' + sample + ';');
    bloom.blendMaterial.visible = false;
  }
}

export function createThreadComposer(renderer: WebGLRenderer, scene: Scene, camera: Camera, monochrome = true) {
  const composer = new EffectComposer(renderer);
  const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.28, 0.55, 1.05);
  const output = new OutputPass();

  streamlineBloom(bloom, output, monochrome && renderer.extensions.has('EXT_color_buffer_float'));

  // Keep full-resolution scene depth. Each bloom mip only receives a single
  // full-screen triangle, so its eleven depth buffers cannot change a pixel.
  for (const target of [bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical]) {
    target.depthBuffer = false;
  }
  // RenderPass writes to readBuffer, bloom adds to it in place, then OutputPass
  // writes straight to the canvas. Never allocate a second full-size HDR buffer.
  output.needsSwap = false;
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(output);
  return { composer, bloom, output };
}
