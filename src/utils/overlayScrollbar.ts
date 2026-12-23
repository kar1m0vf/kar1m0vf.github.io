/** Geometry shared by mouse, touch, keyboard and native scroll projection.
 * The viewport remains the sole owner of scrolling. */
export interface ScrollMetrics {
  maximum: number;
  thumbHeight: number;
  travel: number;
}
export const clampScroll = (value: number, maximum: number) => Math.min(maximum, Math.max(0, value));

export function scrollbarMetrics(viewportHeight: number, contentHeight: number, railHeight: number, minimumThumb = 32): ScrollMetrics {
  const maximum = Math.max(0, contentHeight - viewportHeight);
  if (railHeight <= 0 || viewportHeight <= 0 || contentHeight <= 0) return { maximum, thumbHeight: 0, travel: 0 };
  if (maximum <= 1) return { maximum, thumbHeight: railHeight, travel: 0 };
  // Keep some travel even in extremely short landscape windows.
  const thumbHeight = Math.min(Math.max(0, railHeight - Math.min(12, railHeight * .25)),
    Math.max(minimumThumb, railHeight * viewportHeight / contentHeight));
  return { maximum, thumbHeight, travel: Math.max(0, railHeight - thumbHeight) };
}

export function scrollbarProgress(scrollTop: number, maximum: number) {
  if (maximum <= 1) return 0;
  const position = clampScroll(scrollTop, maximum);
  return maximum - position <= 1 ? 1 : position / maximum;
}

export function thumbScroll(pointerY: number, grabFraction: number, metrics: ScrollMetrics) {
  if (metrics.travel <= 0) return 0;
  return clampScroll((pointerY - grabFraction * metrics.thumbHeight) / metrics.travel * metrics.maximum, metrics.maximum);
}

// Preserve a little reading context like desktop Chromium's native page step:
// one eighth of a short viewport, capped at 40 CSS px on large viewports.
export function pageScrollStep(viewportHeight: number) {
  return Math.max(1, viewportHeight - Math.min(40, viewportHeight * .125));
}

/** Page towards a pressed track coordinate, stopping when the thumb reaches it. */
export function trackPageTarget(pointerY: number, scrollTop: number, viewportHeight: number, metrics: ScrollMetrics) {
  if (metrics.travel <= 0) return scrollTop;
  const current = clampScroll(scrollTop, metrics.maximum);
  const top = scrollbarProgress(current, metrics.maximum) * metrics.travel;
  const bottom = top + metrics.thumbHeight;
  const page = pageScrollStep(viewportHeight);
  if (pointerY > bottom) return Math.max(current, Math.min(current + page, thumbScroll(pointerY, 1, metrics)));
  if (pointerY < top) return Math.min(current, Math.max(current - page, thumbScroll(pointerY, 0, metrics)));
  return current;
}

export function keyScrollTarget(key: string, shift: boolean, scrollTop: number, viewportHeight: number, maximum: number) {
  const page = pageScrollStep(viewportHeight);
  switch (key) {
    case 'ArrowUp': return clampScroll(scrollTop - 40, maximum);
    case 'ArrowDown': return clampScroll(scrollTop + 40, maximum);
    case 'PageUp': return clampScroll(scrollTop - page, maximum);
    case 'PageDown': return clampScroll(scrollTop + page, maximum);
    case ' ': return clampScroll(scrollTop + (shift ? -page : page), maximum);
    case 'Home': return 0;
    case 'End': return maximum;
    default: return undefined;
  }
}

export interface ThumbSample { position: number; time: number }
const SAMPLE_WINDOW_MS = 120;
export const THUMB_INERTIA_TAU = 420;
export const THUMB_INERTIA_MAX_MS = 1500;
export const THUMB_INERTIA_STOP = .0085;

/** Velocity is measured in visible thumb pixels per millisecond, not document
 * pixels: a long story must not produce an unbounded fling from the same gesture. */
export function recordThumbSample(samples: ThumbSample[], position: number, time: number) {
  const last = samples.at(-1);
  if (last && time < last.time) return;
  if (last && time === last.time) last.position = position;
  else samples.push({ position, time });
  while (samples.length > 2 && (samples[0]!.time < time - SAMPLE_WINDOW_MS || samples.length > 12)) samples.shift();
}
export function thumbReleaseVelocity(samples: readonly ThumbSample[], releaseTime: number) {
  const last = samples.at(-1);
  if (!last || releaseTime - last.time > 90 || samples.length < 2) return 0;
  const first = samples.find(sample => last.time - sample.time <= SAMPLE_WINDOW_MS && last.time - sample.time >= 12);
  if (!first) return 0;
  const travel = last.position - first.position;
  if (Math.abs(travel) < 3) return 0;
  const velocity = travel / (last.time - first.time) * Math.exp(-Math.max(0, releaseTime - last.time) / 80);
  if (Math.abs(velocity) < .04) return 0;
  return Math.max(-1.2, Math.min(1.2, velocity));
}

/** Exponential deceleration, integrated analytically so 60/120Hz have the same distance. */
export function thumbInertiaAt(position: number, velocity: number, elapsedMs: number, travel: number) {
  const elapsed = Math.max(0, Math.min(elapsedMs, THUMB_INERTIA_MAX_MS));
  const decay = Math.exp(-elapsed / THUMB_INERTIA_TAU);
  const next = clampScroll(position + velocity * THUMB_INERTIA_TAU * (1 - decay), travel);
  return {
    position: next,
    done: elapsed >= THUMB_INERTIA_MAX_MS || Math.abs(velocity * decay) < THUMB_INERTIA_STOP ||
      next <= 0 || next >= travel,
  };
}
