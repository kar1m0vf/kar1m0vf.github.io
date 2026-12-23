#!/usr/bin/env python3
"""Build the two private-network-free Cyrillic companions. Requires fontTools[woff] and brotli."""
from itertools import product
from pathlib import Path
from math import radians, tan
from fontTools.fontBuilder import FontBuilder
from fontTools.ttLib import TTFont
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.misc.transform import Identity
from fontTools.pens.recordingPen import DecomposingRecordingPen

HERE = Path(__file__).resolve().parent
SRC = HERE / "sources"
OUT = HERE.parents[2] / "public/fonts/ru"
FAMILY = "Afterlight Editorial Cyrillic"
RU = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'
ALPHABET = RU + RU.lower()
# Only real homographs, not "Latin lookalikes". Russian cursive т, п, д,
# в, г, ж, з, и keep their own Cyrillic construction and entry/exit strokes.
SHARED = dict(zip("АВЕЁМНОРСТХаеёорсух", "ABEËMHOPCTXaeëopcyx"))
PUNCT = ' \u00a0\u202f0123456789.,:;!?«»„“”‘’/()[]{}·&%+#№₽–—−…‐‑-©×'
# Tune advances and counter widths separately for complex Cyrillic shapes.
# The width belongs to the letter, NOT an overall scale on a line of text.
UPRIGHT_WIDTH = {
    'Г': .79, 'Д': .785, 'Ж': .80, 'З': .77, 'И': .75, 'Й': .75,
    'К': .77, 'Л': .78, 'П': .745, 'Ц': .77, 'Ч': .77, 'Ш': .765,
    'Щ': .765, 'Ю': .765, 'Я': .77, 'Ф': .77, 'Ы': .78,
    'б': .79, 'в': .77, 'г': .80, 'д': .80, 'ж': .805, 'з': .78,
    'и': .765, 'й': .765, 'к': .785, 'л': .79, 'м': .78, 'н': .77,
    'п': .765, 'т': .79, 'ф': .80, 'ц': .79, 'ч': .79, 'ш': .765,
    'щ': .775, 'ы': .795, 'э': .775, 'ю': .785, 'я': .77,
}
ITALIC_WIDTH = {
    **UPRIGHT_WIDTH, 'Д': .775, 'Ж': .795, 'И': .765, 'Й': .765,
    'д': .835, 'г': .81, 'з': .80, 'и': .80, 'й': .80, 'п': .805,
    'т': .80, 'м': .80, 'щ': .795, 'ш': .795, 'б': .815, 'в': .81,
    'ф': .815, 'л': .81, 'ю': .80, 'я': .79,
}
ADDITIONAL_KERN = {
    **{a+b: -36 for a in 'ГТ' for b in 'далфияёеорас'}, 'Ул':-31,
    'УЛ':-24, 'Ду':-19, 'Г.':-65, 'Г,':-65, 'Г«':-22, 'Т«':-20,
    'Р.':-46, 'Р,':-46, 'ЛТ':-26, 'ЪТ':-24, 'ЬТ':-24,
}
def pair_reader(font):
    """Read frozen foundry GPOS. First matching subtable in a lookup wins."""
    features = font['GPOS'].table.FeatureList.FeatureRecord
    lookups = font['GPOS'].table.LookupList.Lookup
    pairs = [getattr(s, 'ExtSubTable', s)
             for feature in features if feature.FeatureTag == 'kern'
             for i in feature.Feature.LookupListIndex for s in lookups[i].SubTable]
    maps = [({g:i for i,g in enumerate(s.Coverage.glyphs)}, s) for s in pairs]
    def value(a,b):
        for coverage, s in maps:
            if not a or not b or a not in coverage: continue
            if s.Format == 1:
                rec = next((r for r in s.PairSet[coverage[a]].PairValueRecord
                            if r.SecondGlyph == b),None)
                if rec is None: continue
            else:
                rec=s.Class1Record[s.ClassDef1.classDefs.get(a,0)].Class2Record[s.ClassDef2.classDefs.get(b,0)]
            return getattr(rec.Value1,'XAdvance',0) or 0
        return 0
    return value

def draw(font, glyphname, pen, transform):
    glyphs=font.getGlyphSet(); rec=DecomposingRecordingPen(glyphs)
    glyphs[glyphname].draw(rec)
    rec.replay(TransformPen(pen, transform))

def build(italic):
    kind='italic' if italic else 'normal'; style='Italic' if italic else 'Regular'
    I=TTFont(SRC/f'instrument-serif-latin-400-{kind}.woff2')
    P=TTFont(SRC/f'playfair-display-cyrillic-400-{kind}.woff2')
    im,pm=I.getBestCmap(),P.getBestCmap()
    charmap={}; glyphmap={}; metrics={}; source_i={}; source_p={}
    width = ITALIC_WIDTH if italic else UPRIGHT_WIDTH
    names={x:f'uni{ord(x):04X}' for x in ALPHABET+PUNCT}
    tasks=[('.notdef',None)]+[(names[x],x) for x in dict.fromkeys(ALPHABET+PUNCT)]
    for name,char in tasks:
        pen=TTGlyphPen(None); t=Identity
        if char is None:
            src=I; n='.notdef'; adv=src['hmtx'][n][0]
        elif char=='₽':
            src=I; n=im[ord('P')]; adv=src['hmtx'][n][0]
        elif char in ALPHABET and char not in SHARED or char=='№':
            src=P; n=pm[ord(char)]
            # Instrument 720/510 and Playfair 708/514 cap-/x-height. Preserve
            # writing angle after condensing true italic forms, never skew roman.
            sx=width.get(char,.766 if char.isupper() else .785)
            sy=720/708 if char.isupper() or char=='№' else 510/514
            shear=tan(radians(13))*sy-tan(radians(14))*sx if italic else 0
            t=(sx,0,shear,sy,0,0); adv=round(src['hmtx'][n][0]*sx)
        else:
            alias=SHARED.get(char, {'‐':'-', '‑':'-', '\u202f':' '}.get(char,char))
            if ord(alias) not in im: raise ValueError(f'{alias!r} missing')
            src=I; n=im[ord(alias)]; adv=src['hmtx'][n][0]
            if char=='\u202f': adv=140
        draw(src,n,pen,t)
        if char=='₽':
            # Same bowl, stem and writing angle as the Cyrillic Р. A second
            # short crossbar below the counter distinguishes the ruble sign.
            y=244; yy=y+27; lean=tan(radians(13)) if italic else 0
            pen.moveTo((23+lean*y,y)); pen.lineTo((23+lean*yy,yy))
            pen.lineTo((278+lean*yy,yy)); pen.lineTo((278+lean*y,y));pen.closePath()
        glyphmap[name]=g=pen.glyph(); g.recalcBounds({})
        metrics[name]=(adv,getattr(g,'xMin',0))
        if char:
            charmap[ord(char)]=name
            if src is I: source_i[char]=n
            if ord(char) in pm: source_p[char]=pm[ord(char)]
    fb=FontBuilder(1000,isTTF=True);fb.setupGlyphOrder(list(glyphmap));fb.setupCharacterMap(charmap)
    fb.setupGlyf(glyphmap);fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=990,descent=-310,lineGap=0,
                             caretSlopeRise=I['hhea'].caretSlopeRise,caretSlopeRun=I['hhea'].caretSlopeRun)
    fb.setupNameTable({'familyName':FAMILY,'styleName':style,'uniqueFontIdentifier':f'1.000;ALED;AfterlightEditorialCyrillic-{style}',
        'psName':f'AfterlightEditorialCyrillic-{style}','fullName':f'{FAMILY} {style}',
        'version':'Version 1.000','copyright':I['name'].getDebugName(0)+'; '+P['name'].getDebugName(0),
        'licenseDescription':'Licensed under the SIL Open Font License, Version 1.1.',
        'licenseInfoURL':'https://openfontlicense.org/open-font-license-official-text/'})
    fb.setupOS2(version=4,sTypoAscender=990,sTypoDescender=-310,sTypoLineGap=0,
        usWinAscent=990,usWinDescent=310,sxHeight=510,sCapHeight=720,usWeightClass=400,
        fsSelection=129 if italic else 192,usBreakChar=32)
    fb.setupPost(italicAngle=-13 if italic else 0,underlinePosition=-180,underlineThickness=38)
    fb.setupHead(macStyle=2 if italic else 0); fb.font.recalcTimestamp=False
    fb.font['head'].created=fb.font['head'].modified=3818448000  # deterministic sources/outputs
    fb.setupMaxp()
    ins,pfs=pair_reader(I),pair_reader(P)
    kern=[]
    for a,b in product(names,repeat=2):
        v=ins(source_i.get(a),source_i.get(b))
        if not v: v=round(.77*pfs(source_p.get(a),source_p.get(b)))
        if not v: v=ADDITIONAL_KERN.get(a+b,0)
        if v: kern.append(f'pos {names[a]} {names[b]} {v};')
    addOpenTypeFeaturesFromString(fb.font,'languagesystem DFLT dflt; languagesystem cyrl dflt; feature kern {\n'+'\n'.join(kern)+'\n} kern;')
    out=OUT/f'afterlight-editorial-ru-{style.lower()}.woff2'
    fb.font.flavor='woff2';fb.save(out)
    print(out.name, out.stat().st_size, 'bytes;',len(kern),'kerned pairs')
if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True);build(False);build(True)
