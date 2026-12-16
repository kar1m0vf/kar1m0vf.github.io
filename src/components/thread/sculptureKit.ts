import {
  BufferGeometry, Color, ExtrudeGeometry, Group, IcosahedronGeometry, InstancedMesh, Material,
  Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, Shape,
} from 'three';

export interface SculptureKit {
  chrome: Material;
  silver: Material;
  graphite: Material;
  glass: Material;
  white: Material;
  dark: Material;
  glow: Material;
}

export function createKit(): SculptureKit {
  const metal = (color: number, roughness: number, intensity: number, metalness = 1) =>
    new MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: intensity });
  return {
    chrome: metal(0xb3b3b3, .15, 1.43),
    silver: metal(0x999999, .32, 1.16, .91),
    graphite: metal(0x383838, .24, 1.6, .91),
    glass: new MeshPhysicalMaterial({ color: 0x090909, metalness: .85, roughness: .065,
      clearcoat: 1, clearcoatRoughness: .015, envMapIntensity: 2.8 }),
    white: metal(0xeaeaea, .37, 1.1, .56),
    dark: metal(0x0d0d0d, .39, .82, .65),
    glow: new MeshBasicMaterial({ color: new Color().setScalar(1.9), toneMapped: false }),
  };
}

export function disposeSculptures(root: Group, kit: SculptureKit) {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set(Object.values(kit) as Material[]);
  root.traverse(obj => {
    if (obj instanceof InstancedMesh) obj.dispose();
    if (!(obj instanceof Mesh)) return;
    geometries.add(obj.geometry);
    if (Array.isArray(obj.material)) obj.material.forEach(m => materials.add(m));
    else materials.add(obj.material);
  });
  for (const item of [...geometries, ...materials]) item.dispose();
}

// Two separately cut parts of the monogram. The gap through the diagonal
// carries the backlight even when the face is turned away from the key.
export function createMonogram() {
  const kit = createKit();
  const root = new Group();
  const blades = new Group();
  const layers: Group[] = [];
  const shapes = [
    [[-1.46, -1.66], [-.64, -1.66], [-.64, -.37], [-1.46, -1.25]],
    [[-1.46, -1.06], [1.14, 1.66], [.1, 1.66], [-.64, .86], [-.64, 1.66], [-1.46, 1.66]],
    [[-.54, -.26], [.69, -1.66], [1.76, -1.66], [0, .3]],
  ].map(vertices => {
    const shape = new Shape();
    vertices.forEach(([x,y], i) => i ? shape.lineTo(x!,y!) : shape.moveTo(x!,y!));
    shape.closePath();
    return shape;
  });
  const cut = (depth: number, bevel: number) => new ExtrudeGeometry(shapes, {
    depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, steps: 1,
  });
  const body = cut(.107,.021);
  // ExtrudeGeometry emits a face and bevel group for each of the three cuts.
  // Draw all faces together, then all bevels, without changing their geometry.
  const groups = body.groups.slice();
  const indices: number[] = [];
  body.clearGroups();
  for (const finish of [0, 1]) {
    const begin = indices.length;
    for (const group of groups) {
      if (group.materialIndex !== finish) continue;
      for (let i = 0; i < group.count; i++) indices.push(group.start + i);
    }
    body.addGroup(begin, indices.length - begin, finish);
  }
  body.setIndex(indices);
  const edge = cut(.014,.008);
  for (let i = 0; i < 7; i++) {
    const slice = new Group();
    const slab = new Mesh(body, i % 2 ? kit.graphite : [i === 6 ? kit.glass : kit.graphite, kit.chrome]);
    const rim = new Mesh(edge, i === 4 ? kit.glow : kit.chrome);
    rim.position.z = -.047;
    slice.add(slab, rim);
    blades.add(slice);
    layers.push(slice);
  }
  root.add(blades);
  const fragments = new InstancedMesh(new IcosahedronGeometry(1), kit.chrome, 150);
  const dummy = new Object3D();
  const rand = (i: number) => Math.abs(Math.sin(132.4 + i * 91.33) * 4526.34) % 1;
  for (let i = 0; i < fragments.count; i++) {
    const a = rand(i) * Math.PI * 2;
    const radius = 1.98 + 3.3 * rand(i + 492) ** 1.6;
    const size = .004 + .074 * rand(i + 725) ** 6;
    dummy.position.set(Math.cos(a) * radius, Math.sin(a) * radius, rand(i + 382) * 5 - 2.4);
    dummy.rotation.set(a, a * 1.42, radius * 7);
    dummy.scale.set(size * .45, size * (1 + rand(i + 43) * 2), size);
    dummy.updateMatrix();
    fragments.setMatrixAt(i, dummy.matrix);
  }
  root.add(fragments);
  return {
    root,
    get layerCount() { return layers.length; },
    get gap() { return layers[4]!.position.z - layers[3]!.position.z; },
    pose(t: number, x: number, y: number, progress: number, unfold: number, spread = 0) {
      // A shallow fan keeps the silhouette legible while the SVG hands off to glass.
      const fan = Math.sin(Math.PI * unfold);
      const separation = .195 + .017 * Math.sin(t * .62) + progress * .54 + fan * .122 + spread * .26;
      layers.forEach((part, i) => {
        part.position.z = (i - 3) * separation;
        part.rotation.z = (i - 3) * (.007 + progress * .19 + fan * .035 + spread * .026);
      });
      blades.rotation.set(.12 + .095 * Math.cos(t * .37) - y * .2, -.4 + .18 * Math.sin(t * .43) + x * .42 + progress * 2.7 - fan * .28 - spread * .36, -.105 + .04 * Math.cos(t * .33) + progress * .57);
      blades.position.set(-.05, .052 * Math.sin(t * .78), 0);
      fragments.rotation.set(.09 * Math.cos(t * .2), .12 * Math.sin(t * .31), t * .029 + progress * .83);
    },
    dispose: () => disposeSculptures(root, kit),
  };
}
