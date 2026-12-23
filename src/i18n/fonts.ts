let russianFaces: Promise<void> | undefined;

/** Load the tiny localized font companions only when Russian is requested.
 * Reuse network requests across the loader, focus, and the language switch. */
export function prepareRussianFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return Promise.resolve();
  if (russianFaces) return russianFaces;
  russianFaces = Promise.all([
    document.fonts.load('400 16px "Manrope Variable"', 'Камиль Керимов'),
    document.fonts.load('400 16px "Afterlight Editorial Cyrillic"', 'Не гаси свет.'),
    document.fonts.load('italic 400 16px "Afterlight Editorial Cyrillic"', 'Камиль Керимов'),
    document.fonts.load('400 16px "Riven Display Cyrillic"', 'Не гаси свет.'),
  ]).then(() => undefined, () => { russianFaces = undefined; });
  return russianFaces;
}
