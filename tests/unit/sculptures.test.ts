import { Box3, InstancedMesh, Mesh, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { createCollection } from '../../src/components/thread/collection';
import { createMonogram } from '../../src/components/thread/sculptureKit';
import { selectedWork } from '../../src/data/work';

function checkGeometry(root: Object3D, name: string) {
  let meshes = 0;
  let calls = 0;
  let triangles = 0;
  const finishes = new Set();
  root.traverse(node => {
    if (!(node instanceof Mesh)) return;
    meshes++;
    const { geometry } = node;
    const position = geometry.getAttribute('position');
    calls += Array.isArray(node.material) ? geometry.groups.length : 1;
    triangles += (geometry.index?.count ?? position.count) / 3;
    finishes.add(node.material);
    expect(position.count, name).toBeGreaterThanOrEqual(3);
    expect(position.array.every(Number.isFinite), name).toBe(true);
    expect(geometry.getAttribute('normal').array.every(Number.isFinite), name).toBe(true);
    if (geometry.index) {
      expect(geometry.index.array.every((i: number) => i < position.count), name).toBe(true);
    }
    if (node instanceof InstancedMesh) {
      expect(node.instanceMatrix.array.every(Number.isFinite), name).toBe(true);
    }
  });
  expect(meshes, name).toBeGreaterThan(0);
  return { calls, triangles, finishes: finishes.size };
}

describe('3D exhibition', () => {
  it('centres the six sculptures at a common size before camera motion', () => {
    const collection = createCollection();
    try {
      expect(collection.root.children).toHaveLength(6);
      expect(collection.root.children).toHaveLength(selectedWork.length);
      collection.root.children.forEach((form, index) => {
        const name = selectedWork[index]!.title;
        const stats = checkGeometry(form, name);
        expect(stats.calls, name).toBe(stats.finishes);
        expect(stats.calls, name).toBeLessThanOrEqual(7);
        // Baselines before batching. Reused parts must keep their own transforms.
        expect(stats.triangles, name).toBe([13080, 14868, 16912, 17340, 10988, 16220][index]);
        const actual = new Box3().setFromObject(form, true);
        const dimensions = actual.getSize(new Vector3()).toArray();
        const original = [
          [3.38475, 3.33191, 2.49670], [2.29802, 3.93516, 1.68773], [3.62514, 2.56655, 2.09299],
        ][index - 3];
        original?.forEach((value, i) => expect(dimensions[i], name).toBeCloseTo(value, 4));
        const bounds = new Box3().setFromObject(form);
        const size = bounds.getSize(new Vector3()).toArray();
        expect(Math.min(...size), name).toBeGreaterThan(0);
        expect(Math.max(...size), name).toBeCloseTo(4, 4);
        expect(bounds.getCenter(new Vector3()).length(), name).toBeLessThan(.001);
      });
    } finally { collection.dispose(); }
  });

  it('shows only the final selection after a turn, interruption or instant jump', () => {
    const collection = createCollection();
    const visible = () => collection.root.children.flatMap((form, i) => form.visible ? [i] : []);
    const tick = (dt: number) => collection.update(dt, 1, .3, -.4, 0);
    try {
      tick(0);
      expect(visible()).toEqual([0]);
      collection.select(5, false);
      tick(.2);
      expect(visible()).toEqual([0, 5]);
      collection.select(2, false);
      tick(.2);
      expect(visible()).toEqual([0, 2]);
      for (let frame = 0; frame < 60; frame++) tick(1 / 60);
      expect(visible()).toEqual([2]);
      collection.select(4, true);
      tick(0);
      expect(visible()).toEqual([4]);
    } finally { collection.dispose(); }
  });

  it('keeps the opening monogram centred and finite through the reveal and scroll', () => {
    const mark = createMonogram();
    try {
      const stats = checkGeometry(mark.root, 'K');
      expect(stats.calls).toBeLessThanOrEqual(19);
      expect(stats.triangles).toBe(3772);
      const letter = mark.root.children.find(child => !(child instanceof InstancedMesh))!;
      for (const [progress, unfold] of [[0, 0], [0, .5], [0, 1], [.5, 1], [1, 1]] as const) {
        mark.pose(2, -.5, .5, progress, unfold);
        const bounds = new Box3().setFromObject(letter, true);
        const size = bounds.getSize(new Vector3()).toArray();
        expect(size.every(Number.isFinite)).toBe(true);
        expect(Math.min(...size)).toBeGreaterThan(0);
        expect(bounds.getCenter(new Vector3()).length()).toBeLessThan(1);
      }
    } finally { mark.dispose(); }
  });
});

describe('Builder monogram section', () => {
  it('separates the same seven slabs and rims and returns to the exact original pose', () => {
    const mark = createMonogram();
    const body = mark.root.children[0]!;
    const parts = body.children.flatMap(slice => slice.children);
    const transforms = () => {
      mark.root.updateMatrixWorld();
      return parts.map(p => p.matrixWorld.toArray());
    };
    try {
      mark.pose(0, 0, 0, 0, 1);
      const original = transforms();
      expect(mark.layerCount).toBe(7);
      expect(mark.gap).toBeCloseTo(.195);
      for (const spread of [1, 2]) {
        mark.pose(0, 0, 0, 0, 1, spread);
        expect(mark.gap).toBeCloseTo(.195 + .26 * spread);
        body.children.forEach((layer, i) => {
          expect(layer.position.z).toBeCloseTo((i - 3) * mark.gap);
          expect(layer.children[0]).toBe(parts[2 * i]);
          expect(layer.children[1]).toBe(parts[2 * i + 1]);
        });
        expect(transforms()).not.toEqual(original);
      }
      mark.pose(0, 0, 0, 0, 1, 0);
      expect(transforms()).toEqual(original);
    } finally { mark.dispose(); }
  });
});
