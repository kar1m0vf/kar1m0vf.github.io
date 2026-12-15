import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { projectSurfaceTop } from '../../src/components/thread/projectSurface';

describe('scrolling project surface', () => {
  it('keeps a complete sculpture and halo in the same page position while scrolling', () => {
    for (const viewport of [670, 830, 1140]) {
      expect(projectSurfaceTop(1000, 1400, viewport, 800)).toBe(800);
    }
  });

  it('keeps both visible edges when two models cannot fit in one buffer', () => {
    expect(projectSurfaceTop(1000, 1800, 1000, 800)).toBe(1000);
    expect(projectSurfaceTop(900, 2040, 1150, 800)).toBe(1150);
  });

  it('preserves projection at different depths when the canvas is offset on the page', () => {
    const camera = new PerspectiveCamera(42, 1280 / 720, .1, 100);
    camera.position.z = 9.3;
    camera.updateMatrixWorld();
    const project = (offset: number, z: number) => {
      camera.setViewOffset(1280, 720, 34, offset, 420, 720);
      const point = new Vector3(-2, 1.25, z).project(camera);
      return offset + (1 - point.y) * 360;
    };
    for (const viewport of [420, 720, 1140]) {
      const offset = projectSurfaceTop(840, 1320, viewport, 720) - viewport;
      for (const z of [-2, 0, 2]) expect(project(offset, z)).toBeCloseTo(project(0, z), 8);
    }
  });
});
