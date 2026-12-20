#!/usr/bin/env python3
"""Robi podzbiory fontów IBM Plex do public/fonts/ (WOFF2).

Źródło: oficjalne pakiety IBM z npm (licencja SIL OFL 1.1):
  @ibm/plex-sans-variable 1.0.0  (fonts/complete/woff2/IBM Plex Sans Var-Roman.woff2)
  @ibm/plex-mono 2.5.0           (fonts/complete/woff2/IBMPlexMono-Regular.woff2, -Medium.woff2)

Podzbiór: latin + latin-ext (polskie znaki) + znaki jednostek i wzorów
(Ω µ μ π ω φ − ± × ≤ ≥ ≈ → ‖, wąska twarda spacja U+202F).
Plex ma w licencji zastrzeżoną nazwę „Plex”, a podzbiór to zmodyfikowana
wersja fontu, dlatego pliki wyjściowe mają nazwy „Karta Sans” i „Karta Mono”.
Fonty zmiennej szerokości (oś wdth) przycinamy do 100 %, oś wght zostaje 300–700.

Użycie (potrzebne: pip install fonttools brotli):
  mkdir -p /tmp/plex && cd /tmp/plex && npm pack @ibm/plex-sans-variable@1.0.0 @ibm/plex-mono@2.5.0
  for t in *.tgz; do mkdir -p "${t%.tgz}" && tar xzf "$t" -C "${t%.tgz}"; done
  python3 scripts/subset-fonts.py /tmp/plex
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/plex')
OUT = Path(__file__).resolve().parent.parent / 'public' / 'fonts'

UNICODES = (
    # latin
    'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,'
    'U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD,'
    # latin-ext
    'U+0100-024F,U+0259,U+1E00-1EFF,U+2020,U+20A0-20AB,U+20AD-20CF,U+2113,U+2C60-2C7F,U+A720-A7FF,'
    # jednostki i wzory
    'U+03A9,U+03BC,U+03C0,U+03C6,U+03C9,U+2126,U+2016,U+2190-2193,U+2197,U+2248,U+2260,U+2264,U+2265,U+221E'
)
FEATURES = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'mkmk', 'tnum', 'lnum', 'zero', 'frac', 'sups', 'subs', 'case']


def rename(font: TTFont, family: str, style: str) -> None:
    name = font['name']
    full = f'{family} {style}' if style != 'Regular' else family
    ps = f"{family.replace(' ', '')}-{style.replace(' ', '')}"
    for rec in list(name.names):
        if rec.nameID in (1, 3, 4, 6, 16, 17, 21, 22, 25):
            name.removeNames(nameID=rec.nameID)
    for pid, eid, lid in ((3, 1, 0x409), (1, 0, 0)):
        name.setName(family, 1, pid, eid, lid)
        name.setName(style, 2, pid, eid, lid)
        name.setName(f'{family}; {style}; based on IBM Plex', 3, pid, eid, lid)
        name.setName(full, 4, pid, eid, lid)
        name.setName(ps, 6, pid, eid, lid)
    if 'fvar' in font:
        for inst in font['fvar'].instances:
            inst.postscriptNameID = 0xFFFF


def make(src: Path, dst: str, family: str, style: str, limits=None) -> None:
    font = TTFont(src, lazy=False)
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = FEATURES
    opts.name_IDs = ['*']
    opts.name_languages = ['*']
    opts.notdef_outline = True
    opts.drop_tables += ['DSIG']
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=subset.parse_unicodes(UNICODES))
    sub.subset(font)
    if limits:
        font = instancer.instantiateVariableFont(font, limits)
    rename(font, family, style)
    OUT.mkdir(parents=True, exist_ok=True)
    out = OUT / dst
    subset.save_font(font, str(out), opts)
    print(f'{out.relative_to(OUT.parent.parent)}  {out.stat().st_size / 1024:.1f} KiB')


sans = SRC / 'ibm-plex-sans-variable-1.0.0/package/fonts/complete/woff2/IBM Plex Sans Var-Roman.woff2'
mono = SRC / 'ibm-plex-mono-2.5.0/package/fonts/complete/woff2'
make(sans, 'karta-sans-var.woff2', 'Karta Sans', 'Regular', {'wdth': 100, 'wght': (300, 700)})
make(mono / 'IBMPlexMono-Regular.woff2', 'karta-mono-400.woff2', 'Karta Mono', 'Regular')
make(mono / 'IBMPlexMono-Medium.woff2', 'karta-mono-500.woff2', 'Karta Mono', 'Medium')
