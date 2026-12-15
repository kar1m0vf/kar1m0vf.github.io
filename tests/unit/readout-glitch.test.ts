import { expect, test } from 'vitest';
import { readingParts } from '../../src/components/lab/glitchText';

test('RaceFlow preserves decimal points and digits that stayed in place', () => {
  const parts = readingParts('8.69', '8.45', true);
  expect(parts.map(p => p.text).join('')).toBe('8.45');
  expect(parts.filter(p => p.changed).map(p => p.text)).toEqual(['4', '5']);
});

test('the glitch skips shared words, units, separators and unchanged readouts', () => {
  const before = 'All fans · 8.69 min at Sahil';
  const after = 'Sahil · 2.45 min for fans';
  const parts = readingParts(before, after);
  expect(parts.map(p => p.text).join('')).toBe(after);
  expect(parts.filter(p => p.changed).map(p => p.text)).toEqual(['2.45', 'for']);
  expect(readingParts(after, after).some(p => p.changed)).toBe(false);
});

test('ABB aligns digits by place as the hundreds digit enters and leaves', () => {
  const changes = (a: string, b: string) => readingParts(a, b, true)
    .filter(part => part.changed).map(part => [part.text, part.echo]);
  expect(changes('30', '90')).toEqual([['9', '3']]);
  expect(changes('90', '180')).toEqual([['1', '1'], ['8', '9']]);
  expect(changes('180', '30')).toEqual([['3', '8']]);
  expect(changes('78', '78')).toEqual([]);
});
