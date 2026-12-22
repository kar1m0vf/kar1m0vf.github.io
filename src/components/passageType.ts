// The inscription is recovered by the point above the “i”, not by a clock.
// Each interval is expressed in the existing gate's native scroll progress.
export const passageWords = [
  { text: 'Leave', start: .650, end: .706, backwards: true },
  { text: 'a',     start: .620, end: .668, backwards: true },
  { text: 'light', start: .595, end: .646, backwards: false },
  { text: 'on',    start: .627, end: .681, backwards: false },
  { text: 'for',   start: .653, end: .705, backwards: false },
  { text: 'me.',   start: .675, end: .727, backwards: false },
] as const;

export const transmissionStart = .595;
export const transmissionEnd = .727;

export function typeEnvelope(start: number, end: number, p: number) {
  const u = Math.max(0, Math.min(1, (p - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

/** Registers both faces in the same moving slot without reflowing the line.
 * Ratios are registered once per loaded face in native, untransformed slots.
 * Scroll changes six local cuts and one shared registration value, never
 * measures individual glyphs, changes text, schedules a new rAF or runs a timer. */
export function registerPassageType(phrase: HTMLElement) {
  const slots = (face: string) => [...phrase.querySelectorAll<HTMLElement>(
    '[data-riven-words="' + face + '"] [data-riven-token]')];
  const human = slots('human'), orbit = slots('orbit');
  let measure = true, last = NaN;
  let inExposure = false;
  const cachedCuts = passageWords.map(() => NaN);

  const invalidate = () => { measure = true; last = NaN; };
  const sample = (p: number) => {
    const glass = Math.max(transmissionStart, Math.min(transmissionEnd, p));
    // An unusually slow or failed font must not replace the fallback half-way
    // through an *already visible* transmission. Use the real face on reentry.
    const exposed = p >= transmissionStart && p < .88;
    if (exposed && !inExposure) {
      const fallback = !!document.fonts && !document.fonts.check('28px "Riven Display"');
      if (phrase.hasAttribute('data-riven-fallback') !== fallback) {
        phrase.toggleAttribute('data-riven-fallback', fallback); invalidate();
      }
    } else if (!exposed && inExposure && phrase.hasAttribute('data-riven-fallback')) {
      phrase.removeAttribute('data-riven-fallback'); invalidate();
    }
    inExposure = exposed;
    if (glass === last && !measure) return;
    if (measure && p > .56 && p < .88) {
      // The slots are never transformed. Only their inner ink moves.
      const metrics = human.map((slot, i) => [slot.getBoundingClientRect(), orbit[i]!.getBoundingClientRect()] as const);
      for (const [i, [a, b]] of metrics.entries()) {
        if (!a.width || !b.width) continue;
        const set = (el: HTMLElement, relativeOffset: number, ratio: number) => {
          el.style.setProperty('--ink-offset', (relativeOffset * 100).toFixed(5) + '%');
          el.style.setProperty('--ink-stretch', (ratio - 1).toFixed(6));
        };
        set(human[i]!, (b.left - a.left) / a.width, b.width / a.width);
        set(orbit[i]!, (a.left - b.left) / b.width, a.width / b.width);
      }
      measure = metrics.some(([a, b]) => !a.width || !b.width);
    }
    if (last === glass) return;
    last = glass;
    phrase.toggleAttribute('data-type-registering', glass > transmissionStart && glass < transmissionEnd);
    phrase.style.setProperty('--ink-mix', typeEnvelope(transmissionStart, transmissionEnd, glass).toFixed(5));
    for (const [i, word] of passageWords.entries()) {
      const q = typeEnvelope(word.start, word.end, glass);
      if (q === cachedCuts[i]) continue;
      cachedCuts[i] = q;
      const cut = ((word.backwards ? 1 - q : q) * 116 - 8).toFixed(3) + '%';
      for (const [el, fraction] of [[human[i]!, 1 - q], [orbit[i]!, q]] as const) {
        el.dataset.ink = fraction === 1 ? 'full' : fraction === 0 ? 'off' : 'cut';
        if (fraction > 0 && fraction < 1) {
          // Do not slice the tiny standalone serif a: a clipped terminal reads as
          // a stray apostrophe. Only this one glyph trades density in place.
          if (word.text === 'a') el.style.setProperty('--ink-focus', fraction.toFixed(4));
          else el.style.setProperty('--ink-cut', cut);
        }
      }
    }
  };
  return { invalidate, sample };
}
