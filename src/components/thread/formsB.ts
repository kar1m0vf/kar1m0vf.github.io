import {
  Box3, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, Mesh, Path,
  Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry, type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';
import type { SculptureKit } from './sculptureKit';

const tau = Math.PI * 2;

function piece(parent: Group, geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function bevel(shape: Shape, thickness: number, radius: number, segments = 3) {
  return new ExtrudeGeometry(shape, {
    depth: thickness - 2 * radius, bevelThickness: radius, bevelSize: radius,
    bevelSegments: segments, curveSegments: 10,
  }).translate(0, 0, radius - thickness / 2);
}

const piping = (path: Vector3[], radius: number, segments = 32) =>
  new TubeGeometry(new CatmullRomCurve3(path), segments, radius, 8, false);

function sliceOutline(steps: number) {
  const wedge = new Shape();
  wedge.moveTo(-1.81, -.04);
  for (let i = 1; i <= steps; i++) wedge.lineTo(-1.81 + 3.09 * i / steps, -.04 - 1.11 * i / steps);
  wedge.quadraticCurveTo(1.71, 0, 1.28, 1.15);
  for (let i = steps - 1; i >= 0; i--) wedge.lineTo(-1.81 + 3.09 * i / steps, .04 + 1.11 * i / steps);
  wedge.quadraticCurveTo(-1.9, 0, -1.81, -.04);
  return wedge;
}

function cake(k: SculptureKit) {
  const form = new Group();
  const wedge = sliceOutline(1);
  const layer = (y: number, h: number, r: number, material: Material, size = 1, outline = wedge) => {
    const m = piece(form, bevel(outline, h, r), material, 0, y);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(size, size, 1);
    return m;
  };

  layer(-.91, .075, .03, k.chrome, 1.08);
  for (let i = 0; i < 3; i++) {
    const y = -.69 + i * .53;
    layer(y, .335, .055, k.silver);
    layer(y + .212, .117, .035, k.glass);
    layer(y + .31, .068, .023, k.chrome, 1.015);
  }

  // Vary only the lower edge of the poured icing, so the top stays level.
  const glaze = layer(.79, .21, .064, k.dark, 1.025, sliceOutline(84));
  const pos = glaze.geometry.attributes.position!;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const drip = Math.pow((1 + Math.sin(10 * x + 2 * y)) / 2, 3);
    if (z < 0) pos.setZ(i, z - drip * (.12 + .08 * Math.sin(3 * x)));
  }
  glaze.geometry.computeVertexNormals();

  // A rotating six-fluted pastry nozzle, drawn from the tip down to the base.
  const rosette = new ParametricGeometry((u, v, p) => {
    const angle = u * tau;
    const edge = .85 + .15 * Math.cos(6 * angle + v * 11);
    const radius = edge * .28 * Math.pow(v, .68) * (1 + .28 * Math.sin(v * Math.PI));
    p.set(radius * Math.cos(angle) - .1 * (1 - v) ** 4, (1 - v) * .44, radius * Math.sin(angle));
  }, 36, 16);
  for (let i = -2; i <= 2; i++) {
    const m = piece(form, rosette, k.silver, 1.23 - .034 * i * i, .88, i * .425);
    m.rotation.y = i * .38;
  }
  for (const side of [-1, 1]) {
    const strand = Array.from({ length: 51 }, (_, i) => {
      const t = i / 50;
      return new Vector3(-1.52 + t * 2.42, .917 + .037 * Math.cos(14 * Math.PI * t),
        side * (.098 + .846 * t + .038 * Math.sin(14 * Math.PI * t)));
    });
    piece(form, piping(strand, .058, 84), k.chrome);
  }
  const cherry = new ParametricGeometry((u, v, p) => {
    const r = .419 * Math.sin(v * Math.PI) ** .86;
    p.set(r * Math.cos(tau * u), .394 * Math.cos(v * Math.PI) - .117 * Math.exp(-76 * v * v),
      r * Math.sin(tau * u));
  }, 36, 24);
  piece(form, cherry, k.glass, .14, 1.238);
  piece(form, piping([
    new Vector3(.14, 1.5, 0), new Vector3(.08, 1.82, .015),
    new Vector3(-.18, 2.14, .07), new Vector3(-.6, 2.24, .16),
  ], .031), k.chrome);
  piece(form, new SphereGeometry(.046, 12, 8), k.silver, -.6, 2.24, .16);
  form.rotation.set(.25, -.36, -.11);
  return form;
}

function tag(k: SculptureKit) {
  const form = new Group();
  const eyeY = 1.103;
  const blank = new Shape();
  blank.moveTo(-.97, -1.4);
  blank.quadraticCurveTo(-.97, -1.57, -.8, -1.57);
  blank.lineTo(.8, -1.57);
  blank.quadraticCurveTo(.97, -1.57, .97, -1.4);
  blank.lineTo(.97, .83);
  blank.lineTo(.31, 1.52);
  blank.lineTo(-.31, 1.52);
  blank.lineTo(-.97, .83);
  blank.closePath();
  const eye = new Path();
  eye.absarc(0, eyeY, .21, 0, tau, true);
  blank.holes.push(eye);
  piece(form, bevel(blank, .26, .082), k.chrome);
  piece(form, bevel(blank, .1, .037), k.glass, 0, 0, .151);
  piece(form, bevel(blank, .06, .017), k.graphite, 0, 0, -.132);
  for (const z of [-.16, .21]) {
    piece(form, new TorusGeometry(.212, .05, 10, 48), k.silver, 0, eyeY, z);
    piece(form, new TorusGeometry(.298, .009, 6, 48), k.chrome, 0, eyeY, z);
  }
  // The first link passes through the eyelet, each subsequent link twists
  // with respect to its neighbour along the falling arc.
  const arc = new CatmullRomCurve3([
    new Vector3(0, eyeY + .277, 0), new Vector3(.004, 1.96, 0),
    new Vector3(.32, 2.32, .07), new Vector3(.94, 2.31, .22),
    new Vector3(1.38, 1.93, .33), new Vector3(1.54, 1.41, .4),
  ]);
  const link = new TorusGeometry(.142, .034, 8, 24);
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const p = arc.getPointAt(t), tangent = arc.getTangentAt(t);
    const m = piece(form, link, k.chrome, p.x, p.y, p.z);
    m.scale.set(i === 0 ? 2.12 : .85, i === 0 ? 2.26 : 1.56, 1);
    m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), tangent);
    m.rotateY(Math.PI / 2 * (i + 1) - i * .065);
  }
  const mark = new Group();
  mark.position.set(0, -.36, .275);
  mark.rotation.z = -.08;
  form.add(mark);
  const dot = new Shape();
  dot.absarc(0, 0, .271, 0, tau, false);
  const inside = new Path();
  inside.absarc(0, 0, .155, 0, tau, true);
  dot.holes.push(inside);
  const hoop = bevel(dot, .148, .039);
  for (const side of [-1, 1]) piece(mark, hoop, k.white, side * .427, side * -.48);
  piece(mark, new RoundedBoxGeometry(.187, 2.052, .148, 3, .064), k.white).rotation.z = -.566;
  form.rotation.set(.185, -.397, .297);
  return form;
}

function controller(k: SculptureKit) {
  const form = new Group();
  // The thumb wells sit below the high shoulder line. Mirror the same curves
  // across the centre to keep both grips equally wide.
  const pad = new Shape();
  pad.moveTo(0, .883);
  pad.lineTo(1.095, .883);
  pad.bezierCurveTo(1.63, .883, 1.765, .48, 1.88, -.16);
  pad.bezierCurveTo(2.14, -1.527, 1.712, -1.56, 1.26, -.957);
  pad.bezierCurveTo(1.07, -.695, .967, -.466, .634, -.466);
  pad.lineTo(-.634, -.466);
  pad.bezierCurveTo(-.967, -.466, -1.07, -.695, -1.26, -.957);
  pad.bezierCurveTo(-1.712, -1.56, -2.14, -1.527, -1.88, -.16);
  pad.bezierCurveTo(-1.765, .48, -1.63, .883, -1.095, .883);
  pad.closePath();
  piece(form, bevel(pad, .54, .173, 5), k.graphite, 0, 0, -.13);
  piece(form, bevel(pad, .105, .049), k.chrome, 0, 0, .116).scale.set(1.049, 1.087, 1);
  piece(form, bevel(pad, .29, .13, 5), k.silver, 0, 0, .222);
  const disc = (x: number, y: number, z: number, r: number, depth: number, material: Material, top = r) =>
    piece(form, new CylinderGeometry(top, r, depth, 36), material, x, y, z).rotateX(Math.PI / 2);
  const ring = (x: number, y: number, z: number, r: number, wire: number, material: Material) =>
    piece(form, new TorusGeometry(r, wire, 8, 36), material, x, y, z);
  for (const side of [-1, 1]) {
    const x = side * .708;
    piece(form, new RoundedBoxGeometry(.77, .224, .45, 2, .072), k.glass, side * 1.074, 1.014, -.133);
    disc(side * 1.262, .24, .36, .539, .05, k.graphite);
    ring(side * 1.262, .24, .39, .516, .025, k.chrome);
    disc(x, -.384, .363, .41, .104, k.glass, .365);
    ring(x, -.384, .405, .375, .028, k.chrome);
    disc(x, -.384, .51, .254, .238, k.dark, .176);
    disc(x, -.384, .652, .219, .098, k.silver, .311);
    disc(x, -.384, .713, .31, .077, k.graphite, .278);
    ring(x, -.384, .752, .238, .024, k.dark);
    ring(x, -.384, .754, .183, .007, k.chrome);
  }
  const cross = new Shape();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    for (const [j, x, y] of [[0, .107, .107], [1, .107, .369], [2, -.107, .369]] as const) {
      const px = x * Math.cos(a) - y * Math.sin(a), py = y * Math.cos(a) + x * Math.sin(a);
      if (j === 0 && i === 0) cross.moveTo(px, py);
      else cross.lineTo(px, py);
    }
  }
  cross.closePath();
  piece(form, bevel(cross, .188, .033), k.silver, -1.262, .24, .463);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const x = 1.262 + .291 * Math.cos(a), y = .24 + .291 * Math.sin(a);
    disc(x, y, .461, .146, .147, k.glass, .137);
    ring(x, y, .532, .126, .014, k.chrome);
    disc(x, y, .532, .085, .014, i === 1 ? k.glow : k.silver);
  }
  piece(form, new RoundedBoxGeometry(1.22, .703, .115, 3, .055), k.graphite, 0, .565, .369);
  piece(form, new RoundedBoxGeometry(1.13, .602, .06, 2, .028), k.glass, 0, .58, .416);
  piece(form, new RoundedBoxGeometry(.811, .026, .03, 2, .01), k.glow, 0, .248, .423);
  disc(0, -.236, .392, .146, .08, k.graphite);
  ring(0, -.236, .431, .084, .013, k.white);
  form.rotation.set(.231, -.334, .174);
  return form;
}

export function createFormB(index: number, kit: SculptureKit): Group {
  const model = index === 3 ? cake(kit) : index === 4 ? tag(kit) : controller(kit);
  const bounds = new Box3().setFromObject(model, true);
  const size = bounds.getSize(new Vector3());
  model.position.sub(bounds.getCenter(new Vector3()));
  const pivot = new Group();
  pivot.add(model);
  pivot.scale.setScalar(4 / Math.max(size.x, size.y, size.z));
  return pivot;
}
