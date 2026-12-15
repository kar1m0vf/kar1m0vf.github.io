export interface PassageFrame {
  centered: number;
  camera: number;
  visibility: number;
  copy: number;
  light: number;
  reveal: number;
  field: boolean;
  phase: 'connections' | 'enter' | 'through' | 'clearing' | 'signal';
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };

/** The camera passes through successive plates, approaching the light.
 * Crossfade to the demo HTML before resetting the hidden mesh/camera.
 * Reversing scroll retraces the same trip.
 */
export function passageTrajectory(progress: number, scale: number): PassageFrame {
  const p = clamp(progress);
  const field = p >= 0.78;
  const interior = 9.3 + (-46 * scale - 9.3) * smooth((p - 0.18) / 0.44);
  const camera = p < .62 ? interior : -46 * scale - 14 * scale * smooth((p - .62) / .12);
  return {
    centered: smooth(p / 0.18),
    camera: field ? 9.3 : camera,
    visibility: field ? smooth((p - 0.78) / 0.22) : 1 - smooth((p - 0.68) / 0.08),
    copy: 1 - smooth(p / 0.15),
    light: smooth((p - .58) / .2) * (1 - smooth((p - .78) / .22)),
    reveal: smooth((p - .68) / .16),
    field,
    phase: field ? 'signal' : p >= 0.68 ? 'clearing' : p >= 0.3 ? 'through' : p > 0.04 ? 'enter' : 'connections',
  };
}

/** Ease wheel steps only inside the flight. Bound lag on fast flings and
 * converge to the native sticky boundaries without a trailing animation. */
export function advancePassage(current: number, target: number, seconds: number) {
  const limit = Math.min(.04, target * .5, (1 - target) * .5);
  const lag = (current - target) * Math.exp(-Math.max(0, seconds) * 9);
  return Math.abs(lag) < .0001 ? target : target + Math.max(-limit, Math.min(limit, lag));
}
