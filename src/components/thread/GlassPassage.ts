import {
  BackSide, BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group,
  InstancedMesh, type Material, Mesh, Object3D,
} from 'three';
import { createKit, disposeSculptures } from './sculptureKit';

const sector = Math.PI * 2 / 7;
type Profile = readonly (readonly [radius: number, z: number])[];

// Sweep a slab's cross section inwards. The diagonal at each end repeats the
// cut across the K. Shared vertices give the machined lip a continuous glint.
function sweep(profile: Profile, arc: number, steps: number) {
  const points: number[] = [];
  const indices: number[] = [];
  for (const [radius, z] of profile) {
    for (let j = 0; j <= steps; j++) {
      const angle = j * arc / steps + (radius - 2) * .33;
      const v = points.length / 3;
      points.push(radius * Math.cos(angle), radius * Math.sin(angle), z);
      if (j && v > steps) {
        const prev = v - steps - 1;
        indices.push(prev - 1, prev, v - 1, prev, v, v - 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createGlassPassage() {
  const root = new Group();
  const blades = new Group();
  const kit = createKit();
  // Street lamps and the chrome lip are intentionally separate highlights.
  // A broader reflection prevents the studio strip from clipping at grazing angles.
  Object.assign(kit.glass, { roughness: .24, clearcoatRoughness: .22, clearcoat: .48, envMapIntensity: .72 });
  Object.assign(kit.chrome, { roughness: .23, envMapIntensity: .9 });
  Object.assign(kit.silver, { envMapIntensity: .68 });
  const transform = new Object3D();
  root.add(blades);

  // Seven close plates at the mouth, then a more open rhythm along the track.
  // A single camera move passes the last rib before the light at z = -68.
  const layers = Array.from({ length: 36 }, (_, i) => ({
    depth: i < 7 ? .32 - i * .68 : -4.55 - (i - 7) * 2.16,
    angle: .31 + i * .126,
    scale: i < 7 ? 1 - .012 * i : .96 + .045 * Math.sin(i * .48),
  }));
  const repeat = (geometry: BufferGeometry, material: Material | Material[], start: number, end: number, cuts: number[]) => {
    const mesh = new InstancedMesh(geometry, material, (end - start) * cuts.length);
    let instance = 0;
    for (let i = start; i < end; i++) {
      const layer = layers[i]!;
      for (const cut of cuts) {
        transform.position.z = layer.depth;
        transform.rotation.z = layer.angle + sector * cut;
        transform.scale.set(layer.scale, layer.scale, 1);
        transform.updateMatrix();
        mesh.setMatrixAt(instance++, transform.matrix);
      }
    }
    blades.add(mesh);
  };
  const cuts = [0, 1, 2, 3, 4, 5, 6];
  const plate = sweep([
    [2.38, -.29], [2.38, -.035], [2.367, -.006], [2.34, .012],
    [2.28, .015], [2.04, -.03], [1.993, -.032],
    [1.954, -.052], [1.93, -.102], [1.93, -.26], [1.96, -.29],
  ], sector - .028, 16);
  // Polished steel at both edges, an uninterrupted band of smoked glass between.
  const band = 16 * 6;
  plate.addGroup(0, 3 * band, 0);
  plate.addGroup(3 * band, 3 * band, 1);
  plate.addGroup(6 * band, 4 * band, 0);
  repeat(plate, [kit.chrome, kit.glass], 0, 7, cuts);

  const rib = sweep([
    [2.62, -.09], [2.1, -.015], [1.98, -.027], [1.93, -.102], [1.93, -.44], [1.99, -.5],
  ], sector - .047, 10);
  rib.addGroup(0, 2 * 60, 0);
  rib.addGroup(2 * 60, 3 * 60, 1);
  repeat(rib, [kit.graphite, kit.silver], 7, layers.length, cuts);
  repeat(sweep([[1.978, -.027], [1.944, -.051], [1.92, -.111], [1.92, -.182]], .41, 9),
    kit.glow, 0, layers.length, [.13, 3.56]);
  repeat(sweep([[2.325, .022], [2.303, .022]], .118, 4), kit.glow, 0, 1, cuts.map(i => i + .06));

  // A continuous inner lining keeps gaps dark when the viewer crosses a plate.
  kit.dark.side = BackSide;
  const lining = new Mesh(new CylinderGeometry(2.58, 2.58, 68, 56, 1, true), kit.dark);
  lining.rotation.x = Math.PI / 2;
  lining.position.z = -34.4;
  root.add(lining);

  // The two rails stay level while the glass slowly turns around them.
  const rails = new InstancedMesh(new BoxGeometry(.078, .095, 67), kit.chrome, 2);
  const guides = new InstancedMesh(new BoxGeometry(.021, .012, 67), kit.glow, 2);
  transform.rotation.set(0, 0, 0);
  transform.scale.setScalar(1);
  for (const i of [0, 1]) {
    transform.position.set(i ? .63 : -.63, -1.56, -33.55);
    transform.updateMatrix();
    rails.setMatrixAt(i, transform.matrix);
    transform.position.y += .054;
    transform.updateMatrix();
    guides.setMatrixAt(i, transform.matrix);
  }
  root.add(rails, guides);

  return {
    root,
    update(elapsed: number, approach: number) {
      blades.rotation.z = .15 * Math.sin(elapsed * .38) + .62 * approach;
    },
    dispose: () => disposeSculptures(root, kit),
  };
}
