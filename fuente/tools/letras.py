#!/usr/bin/env python3
# Arma las letras del juego en fuentes/*.woff2 (hace falta: pip install fonttools brotli). Solo se corre si cambia alguna letra: los archivos ya están en el repositorio.
# Uso: tools/letras.py <carpeta con node_modules de @fontsource/{lilita-one,overpass,fraunces}, @fontsource-variable/nunito y dejavu-fonts-ttf>
# Cada letra tiene un trabajo:
#   Lilita One   la voz del juego: títulos, nombres y botones
#   Capi Cifras  los números de Lilita, todos del mismo ancho, para relojes y medidores que cambian (derivada de Lilita One, con otro nombre como pide su licencia)
#   Nunito       todo lo que se lee (variable: un solo archivo con todos los pesos)
#   Overpass     los carteles de calles, rutas y centrales del mapa: es una letra pensada para señales de ruta
#   Fraunces     lo que tiene historia: placas, fachadas, la bodega y el diploma
#   signos       flechas, tildes y estrellas que Lilita y Nunito no traen, para que no dependan de las letras de cada computadora (de DejaVu Sans Bold)
import sys, os, shutil
from fontTools.ttLib import TTFont
from fontTools import subset
N = os.path.join(sys.argv[1], 'node_modules'); A = os.path.join(os.path.dirname(__file__), '..', 'fuentes')
LAT = ''.join(chr(c) for c in [*range(32, 127), *range(0xa0, 0x100)]) + '•–—−“”‘’…€\u202f'   # español y portugués completos (en el diploma la gente escribe su nombre)
def corta(src, out, txt, antes=None, fams=None, tags=('kern', 'mark', 'ccmp', 'locl', 'tnum', 'lnum', 'liga', 'calt')):
    f = TTFont(src)
    if antes: antes(f)
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = list(tags); o.name_IDs = ['*']; o.notdef_outline = True; o.drop_tables += ['DSIG']; s = subset.Subsetter(o); s.populate(text=txt); s.subset(f)
    if fams: nombra(f, fams)
    f.flavor = 'woff2'; p = os.path.join(A, out); f.save(p); print(f'{out:16s} {os.path.getsize(p) / 1024:6.1f} KB  {len(f.getBestCmap())} signos')
def nombra(f, fam):
    for r in list(f['name'].names):
        if r.nameID in (1, 16): r.string = fam
        elif r.nameID == 4: r.string = fam
        elif r.nameID == 6: r.string = fam.replace(' ', '')
        elif r.nameID == 3: r.string = fam + ' 1.0'
def parejas(f):   # las diez cifras al mismo ancho, cada una centrada en su casilla
    c, h, g = f.getBestCmap(), f['hmtx'], f['glyf']; W = 612
    for d in '0123456789':
        n = c[ord(d)]; w, l = h[n]; q = g[n]; tinta = q.xMax - q.xMin; x = round((W - tinta) / 2); dx = x - q.xMin
        q.coordinates.translate((dx, 0)); q.recalcBounds(g); h[n] = (W, x)
def punto(f):   # Overpass marca el punto medio como si fuera un acento y el navegador le quita el ancho: quedaba pegado a la palabra que sigue
    f['GDEF'].table.GlyphClassDef.classDefs[f.getBestCmap()[ord('·')]] = 1
L = N + '/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2'
shutil.copy(L, os.path.join(A, 'lilita.woff2'))   # sin tocar: su licencia reserva el nombre para el archivo original
corta(L, 'cifras.woff2', '0123456789', parejas, 'Capi Cifras', ())
corta(N + '/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2', 'nunito.woff2', LAT)
corta(N + '/@fontsource-variable/nunito/files/nunito-latin-ext-wght-normal.woff2', 'nunito-ext.woff2', 'ń')
corta(N + '/@fontsource-variable/nunito/files/nunito-extra-wght-normal.woff2', 'nunito-mas.woff2', '₀₁₂₃₄≈≠≤≥Δμ')
corta(N + '/@fontsource/overpass/files/overpass-latin-800-normal.woff2', 'overpass.woff2', LAT, punto)
corta(N + '/@fontsource/fraunces/files/fraunces-latin-700-normal.woff2', 'fraunces.woff2', LAT)
corta(N + '/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf', 'signos.woff2', '→←↑↓○✓▲★▼▶◀⟲⟳☆⚓⌫♥①②③④⑤⑥●⇧♪⇄✗✦⚡☀', None, 'Capi Signos', ())
