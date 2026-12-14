import { ExtrudeGeometry, Group, Mesh, Shape, type Material } from 'three';
import { createKit, disposeSculptures } from './sculptureKit';

type Point = readonly [number, number];
const tip: Point = [2.62, 0];
const seam: Point = [-1.27, .31];
const corner: Point = [-2.3, 2.05];

// All folds share a nose. The inlaid strips converge towards the outer edge
// without needing textures or a separate rendering pass for the fine lines.
function strip(t: number): Point {
  return [seam[0] + (corner[0] - seam[0]) * t, seam[1] + (corner[1] - seam[1]) * t];
}

export function createLetterGlider(footer: HTMLElement | null) {
  const root = new Group();
  const body = new Group();
  const kit = createKit();
  const wing = new Group();
  const keel = new Group();
  root.add(body);

  function sheet(parent: Group, points: Point[], surface: Material, z: number, thickness: number) {
    const profile = new Shape();
    points.forEach(([x, y], i) => i ? profile.lineTo(x, y) : profile.moveTo(x, y));
    profile.closePath();
    const bevel = Math.min(.009, .35 * thickness);
    const geometry = new ExtrudeGeometry(profile, {
      depth: thickness, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3,
    });
    const face = new Mesh(geometry, [surface, kit.chrome]);
    face.position.z = z;
    parent.add(face);
  }
  sheet(wing, [tip, seam, corner], kit.glass, -.06, .06);
  sheet(wing, [tip, strip(.03), strip(.15)], kit.silver, .009, .014);
  sheet(wing, [tip, strip(.165), strip(.18)], kit.glow, .016, .004);
  sheet(wing, [tip, strip(.75), strip(.96)], kit.chrome, .009, .013);
  sheet(wing, [tip, strip(.975), corner], kit.white, .012, .006);
  sheet(wing, [seam, corner, [-2.17, 1.89], [-1.25, .322]], kit.silver, .011, .01);
  // The engraved K is cut from three tapered strokes along the port wing.
  sheet(wing, [[-1.52, .88], [-1.46, .88], [-1.24, .55], [-1.30, .55]], kit.white, .019, .005);
  sheet(wing, [[-1.399, .715], [-1.32, .735], [-1.103, .88], [-1.211, .88]], kit.white, .019, .005);
  sheet(wing, [[-1.365, .723], [-1.31, .754], [-1.10, .55], [-1.19, .55]], kit.white, .019, .005);
  const underside: Point = [-1.07, -1.25];
  sheet(keel, [tip, seam, underside], kit.graphite, -.015, .03);
  sheet(keel, [tip, [-1.1, -1.15], underside], kit.white, .022, .008);
  const farWing = wing.clone();
  const farKeel = keel.clone();
  farWing.scale.y = farKeel.scale.y = -1;
  body.add(wing, keel, farWing, farKeel);

  let engaged = 0;
  let target = 0;
  const signal = (event: Event) => {
    target = Number(event.target instanceof Element && !!event.target.closest('a, button'));
  };
  const reset = () => { target = 0; };
  footer?.addEventListener('pointerover', signal);
  footer?.addEventListener('pointerleave', reset);
  footer?.addEventListener('focusin', signal);
  footer?.addEventListener('focusout', reset);

  return {
    root,
    pose(t: number, dt: number, x: number, y: number, p: number, viewWidth: number) {
      engaged += (target - engaged) * (1 - Math.exp(-dt * 4));
      const bank = .075 * Math.sin(t * .56) + engaged * .16;
      const fan = .14 + .02 * Math.sin(t * .9) + p * .62;
      wing.rotation.x = fan;
      farWing.rotation.x = -fan;
      // The keel tapers from the ridge to the bottom of the V.
      keel.rotation.x = farKeel.rotation.x = Math.PI / 2;
      farKeel.scale.set(1, 1, -1);
      keel.rotation.x -= .21;
      farKeel.rotation.x += .21;
      body.rotation.set(-.79 + bank + y * .16 - p * .85, -.12 + x * .2 + p * .47,
        .44 + .044 * Math.sin(t * .45) + engaged * .08 - p * .33, 'ZYX');
      body.position.set(.045 + x * .20 - p * 1.1 + engaged * .15,
        .57 + .078 * Math.sin(t * .88) - y * .13 - p * .85 + engaged * .1, -p * 6);
      root.scale.setScalar(Math.min(1.19, viewWidth * .133));
    },
    dispose() {
      footer?.removeEventListener('pointerover', signal);
      footer?.removeEventListener('pointerleave', reset);
      footer?.removeEventListener('focusin', signal);
      footer?.removeEventListener('focusout', reset);
      disposeSculptures(root, kit);
    },
  };
}
