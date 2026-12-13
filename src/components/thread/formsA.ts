import {
  BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, Mesh, Shape,
  SphereGeometry, TorusGeometry, type BufferGeometry, type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { SculptureKit } from './sculptureKit';

const turn = Math.PI * 2;

function part(parent: Group, material: Material, geometry: BufferGeometry, x: number, y: number, z: number) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function block(parent: Group, material: Material, w: number, h: number, d: number, x: number, y: number, z: number, radius = 0) {
  const geometry = radius ? new RoundedBoxGeometry(w, h, d, radius > .06 ? 3 : 1, radius) : new BoxGeometry(w, h, d);
  return part(parent, material, geometry, x, y, z);
}

function ring(parent: Group, material: Material, radius: number, wire: number, z: number, arc = turn, start = 0) {
  const geometry = new TorusGeometry(radius, wire, 8, Math.ceil(72 * arc / turn), arc);
  const mesh = part(parent, material, geometry, 0, 0, z);
  mesh.rotation.z = start;
  return mesh;
}

function disc(parent: Group, material: Material, radius: number, depth: number, z: number) {
  const mesh = part(parent, material, new CylinderGeometry(radius, radius, depth, 64), 0, 0, z);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

// A tilted cut through the tunnel, with the nose emerging from the last arch.
function metro({ silver, graphite, chrome, white, glass, glow, dark }: SculptureKit) {
  const g = new Group();
  g.rotation.set(.22, -.82, .09, 'ZXY');
  ring(g, graphite, 1.33, .13, -.97);
  ring(g, chrome, 1.32, .08, -.78);
  ring(g, glow, 1.195, .013, -.84);
  ring(g, chrome, 1.44, .028, -1.42, 4.9, -.9);
  for (let i = 0; i < 48; i++) {
    const a = i * turn / 48;
    block(g, i % 6 ? silver : glow, .016, i % 6 ? .05 : .12, .03,
      Math.cos(a) * 1.32, Math.sin(a) * 1.32, -.704).rotation.z = a - Math.PI / 2;
  }

  for (const side of [-1, 1]) {
    // The two rails and fine strips of light extend past the body.
    block(g, chrome, .085, .093, 4.85, side * .43, -.87, .03, .019);
    block(g, glow, .018, .02, 4.83, side * .43, -.82, .03);
    for (let j = 0; j < 3; j++) {
      const line = 1.6 + j * .56;
      block(g, j === 1 ? glow : chrome, .012, .012, line, side * (.92 + j * .09), -.55 + .14 * j, -.59);
    }
  }
  for (let i = 0; i < 14; i++) {
    block(g, graphite, 1.32, .062, .09, 0, -.942, 2.3 - .35 * i);
  }
  block(g, graphite, 1.14, .34, 3.56, 0, -.62, -.05, .1);
  block(g, silver, 1.42, 1.49, 3.82, 0, .07, -.03, .24);
  block(g, chrome, 1.39, 1.43, .49, 0, .055, 1.68, .21);
  block(g, dark, 1.35, 1.31, .44, 0, .084, 1.737, .19);
  block(g, glass, 1.22, .69, .19, 0, .19, 1.904, .093);
  block(g, graphite, .68, .112, .12, 0, .588, 1.926, .05);
  block(g, glow, .43, .024, .025, 0, .594, 1.982, .011);
  block(g, silver, 1.16, .23, .17, 0, -.48, 1.895, .078);
  block(g, dark, .56, .121, .068, 0, -.48, 1.956, .033);
  for (let i = -3; i <= 3; i++) {
    block(g, silver, .012, .084, .015, i * .066, -.48, 1.989);
  }
  for (const side of [-1, 1]) {
    const x = side * .705;
    block(g, chrome, .29, .12, .084, side * .396, -.268, 1.961, .037).rotation.z = side * .15;
    block(g, glow, .244, .064, .027, side * .396, -.266, 2.004, .013).rotation.z = side * .15;
    block(g, graphite, .03, .57, 3.36, x, .18, -.025, .013);
    block(g, chrome, .04, .056, 3.37, x, -.396, -.03, .014);
    for (let i = 0; i < 7; i++) {
      const z = 1.365 - i * .466;
      if (i === 1 || i === 5) {
        block(g, dark, .04, 1.055, .45, x, -.03, z, .012);
        block(g, white, .042, 1.019, .414, x + side * .008, -.03, z, .013);
      }
      block(g, glass, .05, .446, .352, x + side * .021, .19, z, .024);
      if (i === 1 || i === 5) block(g, dark, .01, 1.038, .014, x + side * .048, -.03, z);
    }
  }
  for (const z of [-1, .46]) {
    block(g, graphite, .8, .109, .91, 0, .832, z, .042);
    for (let i = -4; i <= 4; i++) block(g, chrome, .663, .026, .02, 0, .89, z + i * .083);
  }
  return g;
}

function documentSheet(g: Group, kit: SculptureKit, x: number, y: number, z: number, tilt: number) {
  const paper = new Group();
  paper.position.set(x, y, z);
  paper.rotation.set(-.14, -.7 * tilt, tilt);
  g.add(paper);
  block(paper, kit.white, .482, .64, .018, 0, 0, 0, .008);
  block(paper, kit.graphite, .19, .045, .007, -.079, .23, .011);
  for (let i = 0; i < 7; i++) {
    const w = i === 6 ? .18 : i % 3 ? .344 : .276;
    block(paper, kit.graphite, w, .012, .005, -.173 + w / 2, .154 - i * .042, .011);
  }
  disc(paper, kit.graphite, .062, .005, .012).position.set(.115, -.207, .012);
  ring(paper, kit.white, .041, .004, .016).position.set(.115, -.207, .016);
}

function bank(kit: SculptureKit) {
  const { graphite, chrome, silver, dark, glass, glow } = kit;
  const g = new Group();
  g.rotation.set(.24, .46, -.075, 'ZXY');
  // Three polished stone steps, each suspended above its inset shadow line.
  for (let i = 0; i < 3; i++) {
    block(g, i === 1 ? graphite : silver, 3.7 - i * .22, .137, 2.02 - i * .18, 0, -1.34 + .144 * i, 0, .032);
  }
  block(g, glass, 2.9, 1.71, .77, 0, -.143, -.267, .052);
  block(g, graphite, 1.01, 1.47, .155, 0, -.28, .173, .034);
  for (let i = -4; i <= 4; i++) {
    block(g, i === 0 ? glow : chrome, .03, 1.405, .023, i * .106, -.28, .257);
  }
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * .555;
    part(g, silver, new CylinderGeometry(.126, .157, 1.36, 32), x, -.13, .558);
    for (let flute = 0; flute < 16; flute++) {
      const a = turn * flute / 16;
      const rib = part(g, chrome, new CylinderGeometry(.014, .02, 1.326, 6),
        x + .139 * Math.cos(a), -.13, .558 + .139 * Math.sin(a));
      rib.rotation.set(-.023 * Math.sin(a), 0, .023 * Math.cos(a));
    }
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const r = .164 + j * .021;
        part(g, j === 1 ? graphite : chrome, new CylinderGeometry(r, r, .054, 20),
          x, -.13 + sign * (.69 + j * .054), .558);
      }
      block(g, silver, .417, .075, .417, x, -.13 + sign * .838, .558, .018);
    }
  }
  block(g, silver, 3.33, .16, 1.61, 0, .786, 0, .029);
  block(g, graphite, 3.49, .096, 1.71, 0, .898, 0, .018);
  block(g, glow, 3.25, .014, .016, 0, .891, .861);
  const roof = new Shape();
  roof.moveTo(-1.768, .97);
  roof.lineTo(0, 1.612);
  roof.lineTo(1.768, .97);
  roof.closePath();
  part(g, graphite, new ExtrudeGeometry(roof, {
    depth: 1.65, steps: 1, bevelSize: .021, bevelThickness: .019, bevelSegments: 2,
  }), 0, 0, -.825);
  for (const s of [-1, 1]) {
    block(g, silver, 1.988, .107, 1.806, .888 * s, 1.341, 0, .022).rotation.z = -.347 * s;
    block(g, chrome, 1.38, .039, .038, .793 * s, 1.184, .85, .009).rotation.z = -.347 * s;
  }
  disc(g, silver, .194, .091, .868).position.y = 1.224;
  ring(g, chrome, .151, .013, .921).position.y = 1.224;
  block(g, graphite, .033, .16, .025, -.045, 1.224, .918);
  for (const s of [-1, 1]) block(g, graphite, .117, .03, .025, .008, 1.224 + s * .04, .918).rotation.z = s * .75;
  documentSheet(g, kit, -1.824, .488, .35, .45);
  documentSheet(g, kit, 1.856, -.675, .895, -.338);
  documentSheet(g, kit, 1.493, 1.77, -.574, -.61);
  return g;
}

function optic({ silver, chrome, graphite, dark, glass, glow }: SculptureKit) {
  const g = new Group();
  g.rotation.set(-.195, -.44, .15, 'ZXY');
  // A cutaway lens with a separate forward focus ring and twelve iris blades.
  disc(g, graphite, 1.46, 1.04, -.287);
  disc(g, dark, 1.183, .238, .277);
  ring(g, silver, 1.382, .114, -.887);
  ring(g, chrome, 1.448, .052, -.558);
  ring(g, chrome, 1.452, .069, .146);
  ring(g, glow, 1.431, .015, .219);
  ring(g, silver, 1.273, .142, .291);
  ring(g, dark, 1.268, .094, .35);
  ring(g, chrome, 1.134, .044, .41);
  ring(g, silver, 1.644, .04, .927, 1.742, -.9);
  ring(g, chrome, 1.693, .017, .927, 2.524, 1.988);
  ring(g, glow, 1.626, .012, .925, 1.056, 2.55);
  for (let i = 0; i < 80; i++) {
    const angle = turn * i / 80;
    const c = Math.cos(angle), s = Math.sin(angle);
    block(g, i % 10 === 0 ? silver : graphite, .075, .08, .501, c * 1.474, s * 1.474, -.206).rotation.z = angle;
    const large = i % 5 === 0;
    block(g, large ? glow : silver, large ? .098 : .047, .014, .012, c * 1.263, s * 1.263, .446).rotation.z = angle;
  }
  const blade = new Shape();
  blade.moveTo(.441, 0);
  blade.quadraticCurveTo(.726, -.011, 1.071, .207);
  blade.quadraticCurveTo(1.055, .475, .824, .694);
  blade.quadraticCurveTo(.612, .334, .381, .213);
  blade.closePath();
  for (let i = 0; i < 12; i++) {
    const petal = new ExtrudeGeometry(blade, {
      depth: .039, bevelSegments: 1, bevelSize: .006, bevelThickness: .005, curveSegments: 6,
    });
    const angle = i * turn / 12;
    part(g, i % 2 ? chrome : silver, petal, 0, 0, .418).rotation.z = angle;
  }
  ring(g, dark, .466, .06, .474);
  ring(g, glow, .419, .013, .52);
  const lens = part(g, glass, new SphereGeometry(.396, 32, 18), 0, 0, .485);
  lens.scale.z = .59;
  disc(g, dark, .3, .036, .573);
  return g;
}

/** Bake the fixed transforms into one mesh per finish. The parent animates the
 * whole assembly, so the fine hardware adds no per-frame matrix updates. */
export function createFormA(index: number, kit: SculptureKit): Group {
  const model = index === 0 ? metro(kit) : index === 1 ? bank(kit) : optic(kit);
  model.updateMatrixWorld();
  const batches = new Map<Material, BufferGeometry[]>();
  model.traverse(child => {
    if (!(child instanceof Mesh)) return;
    const source: BufferGeometry = child.geometry;
    // The bevelled shapes are triangle soups. Index just those pieces so
    // the many rings and cylinders can keep their shared vertices.
    if (!source.index) {
      source.setIndex(Array.from({ length: source.getAttribute('position').count }, (_, i) => i));
    }
    source.applyMatrix4(child.matrixWorld);
    const material: Material = child.material;
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material)!.push(source);
  });
  const group = new Group();
  batches.forEach((geometries, material) => {
    group.add(new Mesh(mergeGeometries(geometries), material));
  });
  // collection.ts centers and normalizes the finished sculpture with the rest.
  return group;
}
