import type { PassageFrame } from './passageTrajectory';

interface Box { top: number; left: number; width: number; height: number }
const ramp = (p: number, from: number, to: number) => {
  const t = Math.max(0, Math.min(1, (p - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/**
 * Fly the live map, not a screenshot or a second scene. The wrapper is never
 * transformed, so even a layout refresh halfway through the flight is safe.
 * The origin is the shared start of the two SVG routes (viewBox 560 × 224).
 */
export function raceLanding(p: number, camera: PassageFrame, scale: number,
  width: number, height: number, box: Box, labTop: number) {
  const unit = box.width / 560;
  const x = box.left + 346 * unit;
  const y = box.top + 149 * unit;
  // On short landscape screens the map can be a whole screen below the
  // entry. Use the normal reveal there rather than fly the light offscreen.
  if (p <= .56 || p >= .99 || unit <= 0 || y - labTop > height - 16) return null;

  const land = ramp(p, .67, .85);
  const zoom = 1 + (1 - land) * (Math.max(1, Math.min(4.5, height / (180 * unit))) - 1);
  const dx = (width * .5 - x) * (1 - land);
  const dy = (height * .5 - y) * (1 - land);
  // Project the last 1.93-unit rib at z=-65.03 using the same 38° vertical
  // field of view. Its chrome edge separates from the mesh then contracts
  // onto the marker; never consult the reset camera after the match cut.
  const matchZ = Math.max(-53, camera.field ? -53 : camera.camera / scale);
  const aperture = Math.min(width * .39, height * 1.93 / (2 * Math.tan(19 * Math.PI / 180) * (65.03 + matchZ)));
  const close = ramp(p, .705, .881);
  const radius = aperture * (1 - close) + unit * 12 * close;
  return {
    gain: ramp(p, .56, .665),
    projection: 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0) scale(' + zoom.toFixed(4) + ')',
    'mark-scale': radius / (50 * unit * zoom),
    'mark-reveal': ramp(p, .89, .955),
    lens: 'rotate(' + (105 * close).toFixed(2) + 'deg) scale(' + (radius / (50 * unit * zoom)).toFixed(4) + ')',
    rim: 1 - ramp(p, .8, .874),
    bloom: ramp(p, .59, .711),
    edge: ramp(p, .73, .869),
    square: ramp(p, .7, .835),
    map: ramp(p, .665, .862),
    trace: ramp(p, .81, .958),
    station: ramp(p, .904, .971),
    labels: ramp(p, .814, .921),
    readout: ramp(p, .887, .985),
  };
}
