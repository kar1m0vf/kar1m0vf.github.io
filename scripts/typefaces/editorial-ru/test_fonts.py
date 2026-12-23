"""Offline contour, metric, charset and layout checks for the Cyrillic companion."""
import unittest
from fontTools.ttLib import TTFont
from build import ALPHABET, FAMILY, OUT, PUNCT, SHARED, SRC, pair_reader


def outlines(font, ch):
    name = font.getBestCmap()[ord(ch)]
    coords, ends, flags = font['glyf'][name].getCoordinates(font['glyf'])
    return list(coords), list(ends), [flag & 1 for flag in flags], font['hmtx'][name][0]


class CyrillicFaces(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.faces = []
        for sheet, kind in [('regular', 'normal'), ('italic', 'italic')]:
            cls.faces.append((sheet, TTFont(OUT / f'afterlight-editorial-ru-{sheet}.woff2'),
                              TTFont(SRC / f'instrument-serif-latin-400-{kind}.woff2')))

    def test_complete_character_set_without_latin_takeover(self):
        for sheet, font, _ in self.faces:
            with self.subTest(sheet=sheet):
                chars = set(map(chr, font.getBestCmap()))
                self.assertEqual(chars, set(ALPHABET + PUNCT))
                self.assertEqual(len(set(ALPHABET)), 66)
                for ch in ALPHABET:
                    pos, ends, _, advance = outlines(font, ch)
                    self.assertTrue(pos and ends and advance > 0)
                self.assertTrue(chars.isdisjoint('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'))

    def test_shared_forms_and_period_keep_original_geometry_and_advance(self):
        for sheet, font, orig in self.faces:
            for ru, source in {**SHARED, '.': '.', ' ': ' '}.items():
                with self.subTest(sheet=sheet, glyph=ru):
                    self.assertEqual(outlines(font, ru), outlines(orig, source))

    def test_same_baseline_and_no_vertical_clipping(self):
        for sheet, font, orig in self.faces:
            with self.subTest(sheet=sheet):
                self.assertEqual(font['head'].unitsPerEm, orig['head'].unitsPerEm)
                for attr in ('ascent', 'descent', 'lineGap'):
                    self.assertEqual(getattr(font['hhea'], attr), getattr(orig['hhea'], attr))
                for attr in ('sxHeight', 'sCapHeight', 'sTypoAscender', 'sTypoDescender', 'sTypoLineGap'):
                    self.assertEqual(getattr(font['OS/2'], attr), getattr(orig['OS/2'], attr))
                for name in font.getBestCmap().values():
                    g = font['glyf'][name]
                    self.assertLessEqual(getattr(g, 'yMax', 0), font['hhea'].ascent)
                    self.assertGreaterEqual(getattr(g, 'yMin', 0), font['hhea'].descent)

    def test_real_italic_distinct_from_slanted_roman(self):
        regular, italic = (self.faces[i][1] for i in (0, 1))
        self.assertEqual(italic['name'].getDebugName(2), 'Italic')
        self.assertTrue(italic['OS/2'].fsSelection & 1)
        self.assertLess(italic['post'].italicAngle, 0)
        # A mechanically sheared Roman has the same topology. These two italic
        # letters have different constructions and different contour lengths.
        for ch in 'дт':
            r, i = outlines(regular, ch), outlines(italic, ch)
            self.assertNotEqual((len(r[0]), r[1]), (len(i[0]), i[1]))

    def test_kerning_and_renamed_derivative(self):
        for sheet, font, _ in self.faces:
            with self.subTest(sheet=sheet):
                self.assertEqual(font['name'].getDebugName(1), FAMILY)
                self.assertIn('Open Font License', font['name'].getDebugName(13))
                self.assertIn('cyrl', [r.ScriptTag for r in font['GPOS'].table.ScriptList.ScriptRecord])
                read = pair_reader(font)
                cmap = font.getBestCmap()
                self.assertLess(read(cmap[ord('Т')], cmap[ord('а')]), 0)


if __name__ == '__main__':
    unittest.main()
