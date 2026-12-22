import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, ShaderMaterial, ShapeUtils, Vector2, type Material,
} from 'three';

type Point = readonly [x: number, y: number];
type Vertex = readonly [x: number, y: number, z: number];
type Surface = 'hull' | 'glass' | 'inlay';
type Batch = { positions: number[]; colours: number[] };

/**
 * Lancer uses its own silhouette from the game's orbit_sprites.py: single
 * long stepped rail, angular collar, small aft fins and a centerline drive.
 * Raised edges and sloped body plates are geometry, not outlines or textures.
 */
export function createRivenLancer() {
  const root = new Group();
  root.name = 'Lancer / departure';
  const batches: Record<Surface, Batch> = {
    hull: { positions: [], colours: [] }, glass: { positions: [], colours: [] }, inlay: { positions: [], colours: [] },
  };
  const colourCache = new Map<string, Color>();
  const palette = {
    rail: '#434543', side: '#252b2d', steel: '#979082', brass: '#b89664',
    lip: '#c0ad8c', spine: '#69635a', pitch: '#1d2223',
  };
  const UNIT = .073;
  function colour(hex: string) {
    let cached = colourCache.get(hex);
    if (!cached) { cached = new Color(hex); colourCache.set(hex, cached); }
    return cached;
  }
  function face(vertices: readonly Vertex[], hex: string, kind: Surface = 'hull') {
    const rgb = colour(hex);
    const xy = vertices.map(([x, y]) => new Vector2(x, -y));
    for (const triangle of ShapeUtils.triangulateShape(xy, [])) {
      const a = xy[triangle[0]!]!, b = xy[triangle[1]!]!, c = xy[triangle[2]!]!;
      if ((b.x-a.x)*(c.y-a.y) - (b.y-a.y)*(c.x-a.x) < 0) triangle.reverse();
      for (const i of triangle) {
        const [x, y, z] = vertices[i]!;
        batches[kind].positions.push((x - 33) * UNIT, (35 - y) * UNIT, z * UNIT);
        batches[kind].colours.push(rgb.r, rgb.g, rgb.b);
      }
    }
  }
  const addTop = (points: readonly Point[], z: number, hex: string, kind: Surface = 'hull') =>
    face(points.map(([x, y]) => [x, y, z]), hex, kind);
  function side(a: Vertex, b: Vertex, c: Vertex, d: Vertex, hex: string, kind: Surface = 'hull') {
    const rgb = colour(hex);
    for (const [x, y, z] of [a, b, c, a, c, d]) {
      batches[kind].positions.push((x - 33) * UNIT, (35 - y) * UNIT, z * UNIT);
      batches[kind].colours.push(rgb.r, rgb.g, rgb.b);
    }
  }
  function slab(points: readonly Point[], base: number, top: number, inset: number, cap: string,
    facet: string, kind: Surface = 'hull') {
    const outline = [...points];
    if (!ShapeUtils.isClockWise(outline.map(([x, y]) => new Vector2(x, y)))) outline.reverse();
    const cx = outline.reduce((sum, p) => sum + p[0], 0) / outline.length;
    const cy = outline.reduce((sum, p) => sum + p[1], 0) / outline.length;
    const raised = outline.map(([x, y]): Point => [x + (cx - x) * inset, y + (cy - y) * inset]);
    const shoulder = base + (top - base) * .46;
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length;
      const [ax, ay] = outline[i]!, [bx, by] = outline[j]!;
      const [ra, rb] = [raised[i]!, raised[j]!];
      side([ax, ay, base], [bx, by, base], [bx, by, shoulder], [ax, ay, shoulder], palette.side, kind);
      side([ax, ay, shoulder], [bx, by, shoulder], [...rb, top], [...ra, top], facet, kind);
    }
    addTop(raised, top, cap, kind);
  }

  // A solid keel and the thick sweeps of the little aft stabilizers.
  slab([[29,18],[37,18],[43,42],[43,53],[37,66],[29,66],[23,53],[23,42]],
    -4.8, 2.2, .06, '#3b3d3a', '#514a40');
  for (const mirror of [false, true]) {
    const hand = (points: readonly Point[]) => points.map(([x, y]): Point => [mirror ? 66 - x : x, y]);
    slab(hand([[27.6,34.2],[23.8,28.7],[18.4,36.1],[12,57.5],[13.3,64],
      [23.6,56],[28.4,53.2],[30.1,44]]), -.9, 3.65, .09, '#78614d', '#a17a55');
    // A valley along the swept spar set back from the distinct amber tip.
    addTop(hand([[23.15,35.4],[20.1,40.5],[15.35,57.65],[20.88,54.25],[24.35,47.55],[25.4,40.45]]),
      3.71, palette.pitch);
    addTop(hand([[13.8,60.2],[20.85,55.75],[20.43,57.07],[14.35,61.68]]), 3.72, '#d5aa73', 'inlay');
    addTop(hand([[18.36,46.4],[19.23,44.6],[19.75,45.22],[18.93,46.98]]), 3.72, '#9e9a87');
    addTop(hand([[17.63,48.18],[18.47,46.45],[18.95,47.11],[18.29,48.84]]), 3.72, '#9e9a87');
  }

  // Extra forward length and stepped shoulders are unique to this craft.
  slab([[29.4,2.2],[36.6,2.2],[38.1,18.2],[42.75,29.6],[42.45,49.5],
    [37,62.45],[29,62.45],[23.6,49.5],[24,29.4],[28.5,19]], -.3, 7.35, .085, '#565752', palette.steel);
  slab([[30.55,3.1],[35.65,3.1],[37,26.15],[38.95,32.6],[36.4,40.7],
    [33,47.1],[28.25,42.45],[26.95,31.35],[29.65,26.1]],
    7.36, 9.4, .065, palette.rail, '#7c7970');
  addTop([[31.62,4.62],[34.7,4.62],[35.85,26.43],[30.9,26.43]], 9.42, palette.pitch);
  addTop([[32.7,5.18],[34.14,5.18],[34.55,25.58],[32.32,25.83]], 9.45, '#cdab74');
  addTop([[35.12,4.78],[35.62,4.87],[36.43,25.53],[35.99,24.8]], 9.46, '#928675');
  for (const y of [7.2, 12.6, 18.3, 23.1]) {
    slab([[29.8 + (y - 5) * -.035,y],[36.02 + (y-5) * .045,y],[36.18 + (y-5) * .045,y+.65],
      [29.77 + (y-5) * -.032,y+.65]], 9.43, 9.65, .10, '#74624e', '#a38560');
  }
  addTop([[32.24,5.25],[33.57,5.25],[33.7,6.77],[32.12,6.77]], 9.47, '#e9cfaa', 'inlay');
  slab([[27.5,31.8],[37.95,31.8],[38.45,41.1],[34.37,47.26],[31.82,47.26],
    [27.47,41.1]], 9.45, 10.65, .14, '#6f6d5b', '#a8a18d');
  slab([[28.7,34],[37.08,34],[36.9,41.45],[33.13,45.63],[29.42,42.07]],
    10.67, 11.38, .12, '#292d27', '#888774', 'glass');
  // The characteristic single angular reflection is on a different finish.
  addTop([[30.26,35.12],[35.25,35.12],[35.25,35.94],[30.38,35.94]], 11.4, '#bab6a4', 'glass');
  addTop([[33.95,35.97],[35.25,35.97],[35.2,38.5],[33.17,39.96],[33.13,39.09],[34.1,38.18]],
    11.4, '#929e90', 'glass');
  slab([[28.69,51.45],[36.8,51.45],[36.4,56.95],[34.62,60.26],[31.53,60.26],[29.89,56.7]],
    7.38, 9.05, .09, '#6c5543', '#ad9676');
  addTop([[29.7,52.61],[36,52.61],[35.93,53.24],[29.98,53.24]], 9.08, '#9a8771');

  // A single low-mounted engine; the broad tail diffuser stops cleanly at the
  // hull. One animated trail has opacity falloff, so no clipping line.
  slab([[28.45,59],[37.6,59],[38.25,64.3],[35.61,67.1],[30.44,67.1],[27.6,64.2]],
    -1.3, 4.9, .16, '#544335', '#bf966a');
  slab([[29.68,62.6],[36.2,62.6],[35.1,66.48],[33.05,67.23],[30.79,66.51]],
    4.92, 5.6, .07, '#cf9a60', '#dfbd90', 'inlay');
  addTop([[31.05,63.45],[35,63.45],[34.55,65.64],[33,66.33],[31.42,65.59]],
    5.62, '#ffcc88', 'inlay');

  const geometries: BufferGeometry[] = [];
  const materials: Material[] = [];
  function addMesh(kind: Surface, material: Material) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(batches[kind].positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(batches[kind].colours, 3));
    geometry.computeVertexNormals();
    geometries.push(geometry); materials.push(material);
    root.add(new Mesh(geometry, material));
  }
  addMesh('hull', new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .43, metalness: .64 }));
  addMesh('glass', new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .24, metalness: .29 }));
  addMesh('inlay', new MeshBasicMaterial({ vertexColors: true }));

  // A single transparent strip in the ship's local space. The diffuser covers
  // its near edge; only the exhaust downstream moves, never its attachment.
  const wake = new BufferGeometry();
  wake.setAttribute('position', new Float32BufferAttribute([
    -.39, (35-65.9)*UNIT, 3.9*UNIT,   .39, (35-65.9)*UNIT, 3.9*UNIT,
    -.39, (35-94.5)*UNIT, 2.1*UNIT,   .39, (35-94.5)*UNIT, 2.1*UNIT,
  ], 3));
  wake.setAttribute('uv', new Float32BufferAttribute([-1,0, 1,0, -1,1, 1,1], 2));
  wake.setIndex([0,2,1, 1,2,3]);
  const wakeMaterial = new ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true, side: DoubleSide, depthWrite: false, forceSinglePass: true,
    vertexShader: `
      varying vec2 plume;
      void main() {
        plume = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 plume;
      void main() {
        // Eddies travel away from the outlet. Different frequencies vary the
        // length, bend and width independently; the bright seat stays steady.
        float throttle = .77 + .093*sin(time*3.7) + .062*sin(time*6.1 + .6);
        float y = plume.y / throttle;
        if (y >= 1.) discard;
        float tail = y*y;
        float roll = sin(13.*y - 6.5*time);
        float sway = (.45*sin(5.*time - 9.*y) + .18*roll)*tail;
        float x = plume.x - sway;
        float radius = (.48 + .15*sin(3.14159*y)) * (1.-y)
                     * (1. + y*(.37*roll + .13*sin(22.*y-8.4*time)));
        // Normal blending, not a broad bloom cloud: edge, copper mantle and
        // a shorter pale tongue carry the motion even on the small phone plate.
        float edge = 1.-smoothstep(radius*.28, radius*1.62+.012, abs(x));
        float mantle = 1.-smoothstep(radius*.12, radius+.008, abs(x));
        float cell = .5 + .5*sin(17.*y - 5.8*time);
        float innerX = abs(x - .14*y*sin(12.*y-5.*time));
        float core = (1.-smoothstep(0., radius*(.62+.16*cell)+.003, innerX))
                   * (1.-smoothstep(.20, .70+.10*cell, y));
        float alpha = edge*(1.-smoothstep(.62,1.,y))*(.64+.30*mantle);
        vec3 color = mix(vec3(.39,.105,.038), vec3(1.00,.335,.10), mantle);
        color = mix(color, vec3(1.85,.98,.48), core);
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
      }`,
  });
  const flame = new Mesh(wake, wakeMaterial);
  flame.name = 'Lancer / live exhaust';
  root.add(flame);
  geometries.push(wake); materials.push(wakeMaterial);

  return {
    root,
    pose(t: number, x: number, y: number, p: number, viewWidth: number, viewHeight: number, engagement: number) {
      const quietBank = Math.sin(t * .49) * .018;
      root.rotation.set(-.35 + y * .075 + quietBank, -.29 + x * .10 + engagement * .085,
        -.68 + x * .035 + quietBank - p * .055, 'ZYX');
      // Height and width limits keep the long, off-axis ship inside the same
      // contact plate on landscape phones as well as tall desktop layouts.
      root.scale.setScalar(Math.min(.87, viewWidth * .175, viewHeight * .147) * (1 - p * .13));
      root.position.set(.12 + x * .05 - p * .11, .2 - p * .12 + Math.sin(t * .63) * .029, 0);
      wakeMaterial.uniforms.time!.value = t;
    },
    dispose() { geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); },
  };
}
