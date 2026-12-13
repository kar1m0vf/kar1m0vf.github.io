import { Vector2, WebGLRenderer, type Camera, type Scene } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function createThreadRenderer(canvas: HTMLCanvasElement) {
  try {
    // Only the full-screen output triangle reaches the canvas. Depth and
    // multisampling for the glass are handled by the offscreen render targets.
    const context = canvas.getContext('webgl2', {
      alpha: true, depth: false, antialias: false, powerPreference: 'high-performance',
    });
    if (!context) return null;
    const renderer = new WebGLRenderer({ canvas, context, alpha: true });
    renderer.setClearColor(0x050709, 0);
    renderer.toneMappingExposure = 1.05;
    return renderer;
  } catch { return null; }
}

export function createThreadComposer(renderer: WebGLRenderer, scene: Scene, camera: Camera) {
  const composer = new EffectComposer(renderer);
  const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.28, 0.55, 1.05);
  const output = new OutputPass();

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
