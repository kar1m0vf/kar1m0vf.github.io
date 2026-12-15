import './GlitchText.css';

// Compare counters from the units place, but match complete words even after reordering.
export function readingParts(previous: string, current: string, digits = false) {
  const tokens = (text: string) => digits ? [...text] : text.match(/[\p{L}’']+|\d+(?:\.\d+)?|\s+|./gu) ?? [];
  const before = tokens(previous);
  const after = tokens(current);
  return after.map((text, index) => {
    const old = before[index + before.length - after.length];
    const changed = digits
      ? /\d/.test(text) && old !== text
      : /[\p{L}\d]/u.test(text) && !before.includes(text);
    return { text, changed, echo: digits ? old ?? text : text };
  });
}

export function glitchText(previous: string | number, current: string | number, digits = typeof current === 'number') {
  return readingParts(String(previous), String(current), digits).map(({ text, changed, echo }, index) =>
    changed ? (
      <span key={index + text} className="readout-glitch" data-echo={echo}>
        <span>{text}</span>
      </span>
    ) : text
  );
}
