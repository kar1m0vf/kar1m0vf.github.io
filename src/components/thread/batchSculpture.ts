import { Box3, BufferGeometry, Group, Mesh, type Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Flatten an opaque, rigid assembly into one draw per finish. The mount is
 * still animated as a whole, with the original triangles and normals. */
export function batchSculpture(model: Group, bounds: 'vertices' | 'parts') {
  model.updateMatrixWorld();
  const batches = new Map<Material, { pieces: BufferGeometry[]; box: Box3 | null }>();
  model.traverse(child => {
    if (!(child instanceof Mesh)) return;
    const material: Material = child.material;
    let batch = batches.get(material);
    if (!batch) {
      batch = { pieces: [], box: bounds === 'parts' ? new Box3() : null };
      batches.set(material, batch);
    }
    // The second trio was framed from the transformed boxes of its individual
    // parts. Retain that envelope so collection.ts uses exactly the same zoom.
    batch.box?.expandByObject(child);
    // Chain links, rosettes and rings reuse geometry with different transforms.
    // Copy the attributes without invoking a procedural geometry constructor.
    const piece = new BufferGeometry().copy(child.geometry);
    if (!piece.index) {
      piece.setIndex(Array.from({ length: piece.getAttribute('position').count }, (_, i) => i));
    }
    batch.pieces.push(piece.applyMatrix4(child.matrixWorld));
  });
  const result = new Group();
  batches.forEach(({ pieces, box }, material) => {
    const geometry = mergeGeometries(pieces);
    if (box) geometry.boundingBox = box;
    result.add(new Mesh(geometry, material));
  });
  return result;
}
