/**
 * All coordinates are in CSS pixels from the top of the story. The existing
 * viewport-high buffer can center on the complete sculpture(s) plus glow for
 * most of the scroll. If the incoming and outgoing models straddle opposite
 * edges and that union no longer fits, cover the visible slice instead. Never
 * stretch the buffer or allocate a second one for the overlap.
 */
export function projectSurfaceTop(first: number, last: number, viewport: number, height: number) {
  if (last - first > height) return viewport;
  return (first + last - height) / 2;
}
