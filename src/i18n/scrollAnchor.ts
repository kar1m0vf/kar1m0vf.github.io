/**
 * Switching language can change the height of all of the chapters above this
 * one (especially at 320px). Keep the same shot or reading landmark, not the
 * old document pixel. Reads only on an explicit language change, never scroll.
 */
export function captureLocaleAnchor(): (() => void) | undefined {
  const y = window.scrollY;
  if (y < 2) return;
  const instant = (top: number) => {
    if (Math.abs(top - window.scrollY) > 1) window.scrollTo({ top, behavior: 'instant' });
  };
  for (const [section, pinned] of [
    ['#blaster-passage', '.riven-passage__stage'],
    ['#connections', '.thread-passage__sticky'],
    ['.flight', '.flight__pin'],
  ] as const) {
    const el = document.querySelector(section);
    const stage = el?.querySelector(pinned);
    if (!el || !stage) continue;
    const box = el.getBoundingClientRect();
    const travel = box.height - stage.getBoundingClientRect().height;
    if (travel < 1 || box.top > 0 || -box.top >= travel) continue;
    const progress = -box.top / travel;
    return () => {
      if (!el.isConnected) return;
      const updated = el.getBoundingClientRect();
      if (!updated.height) return;
      instant(window.scrollY + updated.top + progress * Math.max(0, updated.height - stage.getBoundingClientRect().height));
    };
  }
  // Use an actual reading landmark, not the modal/toolbar over the page.
  const marker = innerHeight * .33;
  let nearest: Element | undefined;
  let previousTop = 0;
  let distance = Infinity;
  for (const el of document.querySelectorAll('main section[id],main h1,main h2,main h3,.case-article .reading p')) {
    if (el.closest('dialog, [hidden], [aria-hidden="true"]')) continue;
    const box = el.getBoundingClientRect();
    const score = Math.abs(box.top - marker);
    if (box.height && box.top <= innerHeight && box.bottom >= 0 && score < distance) {
      nearest = el; previousTop = box.top; distance = score;
    }
  }
  if (!nearest) return;
  const anchor = nearest;
  return () => {
    if (anchor.isConnected) instant(window.scrollY + anchor.getBoundingClientRect().top - previousTop);
  };
}
