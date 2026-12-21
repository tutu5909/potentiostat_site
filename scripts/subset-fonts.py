#!/usr/bin/env python3
"""Robi fonty strony w public/fonts/ (WOFF2) z oficjalnych plików GitHuba.

Źródła (licencja SIL OFL 1.1, pliki z repozytoriów GitHuba):
  Mona Sans 2.027      https://github.com/github/mona-sans
                       fonts/variable/MonaSansVF[wdth,opsz,wght].ttf
  Monaspace Neon 1.400 https://github.com/githubnext/monaspace
                       fonts/Variable Fonts/Monaspace Neon/Monaspace Neon Var.ttf

Pobranie (do jednego katalogu, nazwy plików jak niżej):
  curl -L -o MonaSansVF-wdth-opsz-wght.ttf \
    'https://raw.githubusercontent.com/github/mona-sans/main/fonts/variable/MonaSansVF%5Bwdth%2Copsz%2Cwght%5D.ttf'
  curl -L -o MonaspaceNeonVar.ttf \
    'https://raw.githubusercontent.com/githubnext/monaspace/main/fonts/Variable%20Fonts/Monaspace%20Neon/Monaspace%20Neon%20Var.ttf'
  python3 scripts/subset-fonts.py /ścieżka/do/katalogu        (potrzebne: pip install fonttools brotli)

Wynik:
  fala-sans.woff2    Mona Sans: osie wght 400–700 i wdth 100–125 zostają (grubość i szerokość
                     ustawiamy w CSS), rozmiar optyczny przypięty na 20 (krój „tekstowy”;
                     nagłówki dostają ciaśniejszy tracking w CSS). Łacina + łacina rozszerzona A
                     (polskie znaki) + symbole z treści. Wszystko inne: ok. 84 KB.
  fala-symbols.woff2 Znaki, których Mona Sans nie ma (Ω Δ ′ ″ ∥ ↗), wzięte z Monaspace Neon
                     (ten sam „dom” krojów GitHuba, więc nadal tylko dwa kroje na stronie)
                     i rozstawione proporcjonalnie zamiast w stałej komórce. CSS dokłada je
                     do rodziny „Fala Sans” przez unicode-range.
  fala-mono.woff2    Monaspace Neon 400 tylko do odczytów przy wykresach i kodu: ASCII,
                     cyfry, jednostki.

Obie licencje zastrzegają nazwy (Reserved Font Name): Mona Sans – „Mona”, Monaspace –
„Monaspace”, „Argon”, „Neon”, „Xenon”, „Radon”, „Krypton”. Podzbiór to zmodyfikowana
wersja fontu, więc pliki wyjściowe mają własne nazwy („Fala Sans”, „Fala Mono”, „Fala Symbols”),
a skrypt sprawdza, że zastrzeżone słowa nie zostały w nazwach fontu. Informacje o prawach
autorskich (nameID 0) i licencji zostają, a pełne teksty licencji leżą obok fontów.
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/fonts')
OUT = Path(__file__).resolve().parent.parent / 'public' / 'fonts'

RESERVED = ('mona', 'monaspace', 'argon', 'neon', 'xenon', 'radon', 'krypton')
NAME_IDS = (1, 2, 3, 4, 6, 16, 17, 18, 21, 22, 25)

# łacina (jak podzbiór „latin”) + łacina rozszerzona A (polskie, czeskie, niemieckie… znaki)
LATIN = ('U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,'
         'U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+FEFF,U+FFFD')
LATIN_EXT_A = 'U+0100-017F'
# symbole z treści, które Mona Sans ma (μ, π, ≈, ≠, ≤, ≥, ∞)
SANS_SYMBOLS = 'U+03BC,U+03C0,U+2248,U+2260,U+2264,U+2265,U+221E'
# czego Mona Sans nie ma → fala-symbols.woff2; boczne odstępy w em po rozstawieniu
SYMBOLS = {0x0394: .03, 0x2206: .03, 0x03A9: .07, 0x2126: .07, 0x2032: .04, 0x2033: .04,
           0x2225: .09, 0x2016: .09, 0x2197: .05}
# odczyty i kod: drukowalne ASCII + jednostki i znaki pomiarowe
MONO = ('U+0020-007E,U+00A0,U+00B0,U+00B1,U+00B2,U+00B5,U+00B7,U+00D7,U+0394,U+03A9,U+2126,'
        'U+2013,U+2014,U+2026,U+2032,U+2033,U+2192,U+2212,U+2248,U+2264,U+2265')

# Monaspace nie ma nameID 0 – wpisujemy informację o prawach z pliku LICENSE repozytorium
NEON_COPYRIGHT = ('Copyright (c) 2023, GitHub https://github.com/githubnext/monaspace with Reserved Font Name '
                  '"Monaspace", including subfamilies: "Argon", "Neon", "Xenon", "Radon", and "Krypton"')

SANS_FEATURES = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'mkmk', 'tnum', 'pnum', 'lnum', 'case', 'rlig']
MONO_FEATURES = ['kern', 'ccmp', 'locl', 'mark', 'mkmk', 'case']


def options() -> subset.Options:
    o = subset.Options()
    o.flavor = 'woff2'
    o.name_IDs = ['*']
    o.name_languages = ['*']
    o.notdef_outline = True
    o.drop_tables += ['DSIG']
    return o


def cut(src: Path, unicodes, features) -> TTFont:
    font = TTFont(src, lazy=False)
    o = options()
    o.layout_features = features
    sub = subset.Subsetter(o)
    sub.populate(unicodes=unicodes)
    sub.subset(font)
    return font


def alias(font: TTFont, pairs: dict) -> None:
    """Dopisuje do cmap znaki, które mają wyglądać jak istniejący glif (np. µ → μ)."""
    best = font.getBestCmap()
    for new, existing in pairs.items():
        glyph = best[existing]
        for table in font['cmap'].tables:
            if table.isUnicode():
                table.cmap[new] = glyph


def rename(font: TTFont, family: str, based_on: str, copyright: str | None = None) -> None:
    name = font['name']
    if copyright and not name.getDebugName(0):
        for pid, eid, lid in ((3, 1, 0x409), (1, 0, 0)):
            name.setName(copyright, 0, pid, eid, lid)
    style = 'Regular'
    ps = family.replace(' ', '') + '-' + style
    for rec in list(name.names):
        if rec.nameID in NAME_IDS or rec.nameID >= 256:
            name.removeNames(nameID=rec.nameID)
    for pid, eid, lid in ((3, 1, 0x409), (1, 0, 0)):
        name.setName(family, 1, pid, eid, lid)
        name.setName(style, 2, pid, eid, lid)
        name.setName(f'{family}; {style}; potentiostat.wavecross.eu', 3, pid, eid, lid)
        name.setName(family, 4, pid, eid, lid)
        name.setName(ps, 6, pid, eid, lid)
        name.setName(f'Modified version (subset) of {based_on}, SIL Open Font License 1.1. '
                     'Renamed as the licence requires for Reserved Font Names.', 10, pid, eid, lid)
    # nazwy osi i wartości (nameID ≥ 256) były usunięte razem z nazwami stylów –
    # osie dostają nowe, neutralne nazwy, a nazwane instancje i wartości STAT znikają
    axis_names = {'wght': 'Weight', 'wdth': 'Width', 'opsz': 'Optical size', 'slnt': 'Slant', 'ital': 'Italic'}
    axis_ids = {tag: name.addName(label) for tag, label in axis_names.items()}
    if 'fvar' in font:
        font['fvar'].instances = []
        for axis in font['fvar'].axes:
            axis.axisNameID = axis_ids[axis.axisTag]
    if 'STAT' in font:
        stat = font['STAT'].table
        stat.AxisValueArray = None
        stat.AxisValueCount = 0
        stat.ElidedFallbackNameID = 2
        for axis in stat.DesignAxisRecord.Axis:
            axis.AxisNameID = axis_ids.get(axis.AxisTag, 2)
    for rec in name.names:
        if rec.nameID in NAME_IDS:
            text = rec.toUnicode().lower()
            bad = [w for w in RESERVED if w in text]
            assert not bad, f'zastrzeżona nazwa {bad} w nameID {rec.nameID}: {rec.toUnicode()}'


def respace(font: TTFont, sidebearings: dict) -> None:
    """Glify z fontu o stałej szerokości → odstępy jak w składzie proporcjonalnym."""
    upm = font['head'].unitsPerEm
    best = font.getBestCmap()
    glyf, hmtx = font['glyf'], font['hmtx']
    for cp, sb in sidebearings.items():
        n = best[cp]
        g = glyf[n]
        g.recalcBounds(glyf)
        side = round(sb * upm)
        g.coordinates.translate((side - g.xMin, 0))
        g.recalcBounds(glyf)
        hmtx[n] = (g.xMax - g.xMin + 2 * side, g.xMin)
    # stała szerokość przy każdej grubości: bez HVAR szerokość bierze się z gvar (tu bez zmian)
    if 'HVAR' in font:
        del font['HVAR']


def save(font: TTFont, dst: str) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    out = OUT / dst
    subset.save_font(font, str(out), options())
    print(f'{out.relative_to(OUT.parent.parent)}  {out.stat().st_size / 1024:.1f} KiB')


mona = SRC / 'MonaSansVF-wdth-opsz-wght.ttf'
neon = SRC / 'MonaspaceNeonVar.ttf'

# 1. Fala Sans (Mona Sans)
sans = cut(mona, subset.parse_unicodes(','.join([LATIN, LATIN_EXT_A, SANS_SYMBOLS])), SANS_FEATURES)
sans = instancer.instantiateVariableFont(sans, {'wght': (400, 700), 'wdth': (100, 125), 'opsz': 20})
# µ (znak mikro) jak greckie μ, wąska twarda spacja (U+202F) i spacja cienka jak twarda spacja
alias(sans, {0x00B5: 0x03BC, 0x202F: 0x00A0, 0x2009: 0x00A0})
rename(sans, 'Fala Sans', 'Mona Sans by GitHub (https://github.com/github/mona-sans)')
save(sans, 'fala-sans.woff2')

# 2. Fala Symbols (Monaspace Neon, rozstawione proporcjonalnie)
sym = cut(neon, list(SYMBOLS), [])
sym = instancer.instantiateVariableFont(sym, {'slnt': 0, 'wdth': 112.5, 'wght': (400, 700)})
respace(sym, SYMBOLS)
rename(sym, 'Fala Symbols', 'Monaspace Neon by GitHub Next (https://github.com/githubnext/monaspace)', NEON_COPYRIGHT)
save(sym, 'fala-symbols.woff2')

# 3. Fala Mono (Monaspace Neon 400, odczyty i kod)
mono = cut(neon, subset.parse_unicodes(MONO), MONO_FEATURES)
mono = instancer.instantiateVariableFont(mono, {'slnt': 0, 'wdth': 100, 'wght': 400})
alias(mono, {0x202F: 0x0020, 0x2009: 0x0020})
rename(mono, 'Fala Mono', 'Monaspace Neon by GitHub Next (https://github.com/githubnext/monaspace)', NEON_COPYRIGHT)
save(mono, 'fala-mono.woff2')


# ── Fallback bez przesunięć układu ─────────────────────────────────────────────
# Zanim font się wczyta, tekst rysuje Arial (Windows, macOS) albo Liberation Sans (Linux;
# ma te same szerokości co Arial). size-adjust wyrównuje średnią szerokość znaków do Fala Sans,
# a ascent/descent-override – położenie linii bazowej, więc podmiana fontu nie przesuwa tekstu.
# Wartości wklejasz do src/styles/fonts.css (skrypt je wypisuje).
SAMPLE = ('Tani potencjostat z EIS. Mierzy w przeglądarce. Woltamperometria i EIS do 200 kHz przez USB-C, '
          'bez instalacji. Dla laboratoriów, uczelni i pracowni, od 350 €. Low-cost potentiostat with EIS. '
          'Measures in your browser. Voltammetry and EIS up to 200 kHz over USB-C, nothing to install. '
          'Zażółć gęślą jaźń. Budowa, techniki, specyfikacja, porównanie, cena. 0123456789')
FALLBACKS = {
    'regular': ['/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf', 'C:/Windows/Fonts/arial.ttf',
                '/System/Library/Fonts/Supplemental/Arial.ttf', '/Library/Fonts/Arial.ttf'],
    'bold': ['/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf',
             '/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/Library/Fonts/Arial Bold.ttf'],
}


def avg_width(font: TTFont) -> float:
    best, hmtx, upm = font.getBestCmap(), font['hmtx'], font['head'].unitsPerEm
    widths = [hmtx[best[ord(c)]][0] for c in SAMPLE if ord(c) in best]
    return sum(widths) / len(widths) / upm


def fallback_css() -> None:
    found = {k: next((p for p in v if Path(p).exists()), None) for k, v in FALLBACKS.items()}
    if not all(found.values()):
        print('(brak Arial / Liberation Sans – pomijam wartości dla fontu zastępczego)')
        return
    hhea = TTFont(OUT / 'fala-sans.woff2')['hhea']
    upm = TTFont(OUT / 'fala-sans.woff2')['head'].unitsPerEm
    for label, loc, kind in (('tekst 400', {'wght': 400, 'wdth': 100}, 'regular'),
                             ('nagłówki 600', {'wght': 600, 'wdth': 100}, 'bold'),
                             ('H1 600 / 112,5 %', {'wght': 600, 'wdth': 112.5}, 'bold'),
                             ('etykiety 600 / 125 %', {'wght': 600, 'wdth': 125}, 'bold')):
        target = instancer.instantiateVariableFont(TTFont(OUT / 'fala-sans.woff2'), loc)
        k = avg_width(target) / avg_width(TTFont(found[kind]))
        print(f'{label:22} size-adjust: {k * 100:.2f}%; ascent-override: {hhea.ascent / upm / k * 100:.2f}%; '
              f'descent-override: {-hhea.descent / upm / k * 100:.2f}%; line-gap-override: 0%;')


fallback_css()
