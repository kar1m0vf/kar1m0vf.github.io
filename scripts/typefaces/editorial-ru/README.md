# Afterlight Editorial Cyrillic

A compact, project-specific **Cyrillic companion**, not a new version of either
source typeface. English continues to use the site's original Instrument Serif.
The Russian family has separate upright and italic faces and no Latin alphabet.
Use the original Latin face second in the font stack for Latin project names.

## Inputs and changes

- Instrument Serif (Regular / Italic 1.000, Latin): the site's original
  Fontsource assets. Supplies the metrics, punctuation and exact outlines for
  genuine cross-script homographs. Copyright 2022 The Instrument Serif Project
  Authors. <https://github.com/Instrument/instrument-serif>
- Playfair Display (Regular / Italic 1.203, Cyrillic): frozen Cyrillic subsets.
  Supplies the starting structures for Cyrillic-specific letters. Copyright
  2017 The Playfair Display Project Authors. <https://github.com/clauseggers/Playfair-Display>
- The generator adjusts widths and vertical proportions by glyph, compensates the
  real italic's slant as it condenses the forms, fits advances and pairs, and
  constructs the ruble sign from the companion's own letterform. These are
  adaptations of licensed outlines, not a claim that every shape was drawn from
  scratch. The derivative has its own family and PostScript names.

The original subsets are in `sources/` for reproducible builds, with both
copyright notices and SIL OFL 1.1 license texts in `public/fonts/ru/`. The
generated font files remain under SIL OFL 1.1. They are the **only fonts**
from this directory shipped to site visitors (via `public/fonts/ru/`); the
source subsets, Python scripts and specimen are build/development material.

## Rebuild and verify

With Python 3, fontTools with WOFF2 support, and Brotli:

    python3 scripts/typefaces/editorial-ru/build.py
    python3 scripts/typefaces/editorial-ru/test_fonts.py

The tests read the generated WOFF2 files and check all 66 letters, separation
from the Latin alphabet, genuine italic structures, exact shared glyph and
period coordinates/advances, clipping against the original metrics, kerning,
font names, and license metadata. The regular period bbox in font coordinates
is (54, −9, 159, 96) with advance 213, UPM 1000. This is the original ink
used by the localized portal, not an approximate dot drawn by the page.

View the [layout specimen](../../../docs/typefaces/editorial-ru.html) under a
local HTTP server rooted at this checkout. A [PNG specimen](../../../docs/typefaces/editorial-ru.png)
shows both actual faces alongside the portfolio's normal and italic Latin.
