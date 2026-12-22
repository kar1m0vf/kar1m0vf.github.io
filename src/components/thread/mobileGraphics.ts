// Mobile GPUs have less room for several HDR canvases at once. The desktop
// story keeps the original warm renderers; mobile releases distant intro GPU
// resources and lets the Blaster renderer wait for the now-invisible gate.
export const mobileGraphicsQuery = '(pointer: coarse), (max-width: 740px)';

// Geometry/program creation must not contend with an inertial touch scroll.
export const mobileShipWarmDelayMs = 320;

export function mobileGraphicsBudget() {
  return window.matchMedia(mobileGraphicsQuery);
}
