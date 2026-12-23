"""Ko-fi banner pro README a hru, ve stejném designu jako M-powerplay-FX. Text jako křivky, aby vypadal všude stejně.
použití: python3 assets/kofi.py složka_se_saira_woff2   potřebuje: fonttools brotli segno
zapíše bannery a tlačítka v angličtině a češtině do docs/img (README) a do app (záložka Podpořit ve hře). Písmo Saira (SIL Open Font License 1.1)."""
import sys, os, glob, segno
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

URL = 'https://ko-fi.com/martinfilip'
LANG = {
    'en': dict(title='This project runs on coffee', sub='Free for everyone. If it made your flights more fun, buy me one.',
               button='Support Me', wide='Support me on Ko-fi', label='Support MFPV Simulator on Ko-fi'),
    'cs': dict(title='Tenhle projekt běží na kávě', sub='Je zdarma pro všechny. Jestli tě létání baví, kup mi jednu.',
               button='Podpoř mě', wide='Podpoř mě na Ko-fi', label='Podpoř MFPV Simulator na Ko-fi'),
}
F = {}

def fonts(w):
    # latin a latin-ext jsou zvlášť, kvůli háčkům a čárkám bereme znak z té, která ho má
    if w not in F:
        F[w] = [instantiateVariableFont(TTFont(glob.glob(sys.argv[1] + '/saira-%s-wght-normal.woff2' % s)[0]), {'wght': w}) for s in ('latin', 'latin-ext')]
    return F[w]

def text(s, x, y, size, col, w=600, right=False):
    parts = []
    for c in s:
        for f in fonts(w):
            m = f.getBestCmap()
            if ord(c) in m: parts.append((f, m[ord(c)])); break
        else: raise SystemExit('chybí znak %r' % c)
    widths = [f.getGlyphSet()[g].width * size / f['head'].unitsPerEm for f, g in parts]
    if right: x -= sum(widths)
    out = []
    for (f, g), wd in zip(parts, widths):
        gs = f.getGlyphSet(); k = size / f['head'].unitsPerEm
        p = SVGPathPen(gs, ntos=lambda v: '%.1f' % v)
        gs[g].draw(TransformPen(p, (k, 0, 0, -k, x, y)))
        out.append(p.getCommands()); x += wd
    return '<path fill="%s" d="%s"/>' % (col, ''.join(out))

def cup(x, y, s, col):
    return ('<g transform="translate(%g %g) scale(%g)" fill="none" stroke="%s" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
            '<rect x="4" y="9.500" width="12" height="10" rx="3" fill="%s" stroke="none"/><path d="M16 11.500h1.500a2.700 2.700 0 0 1 0 5.400H16"/>'
            '<path stroke-width="1.600" d="M8 3c-1.200 1.500 1.200 2.300 0 4M12 3c-1.200 1.500 1.200 2.300 0 4"/></g>') % (x, y, s, col, col)

q = [list(r) for r in segno.make(URL, error='l', micro=False).matrix]; N = len(q); P = 4.6; X, Y = 611, 26
QR = ('<rect x="%g" y="%g" width="%g" height="%g" rx="8" fill="#fff"/>' % (X - 12, Y - 12, N * P + 24, N * P + 24) +
      '<path fill="#000" shape-rendering="crispEdges" d="%s"/>' % ''.join('M%.1f %.1fh%.1fv%.1fh-%.1fz' % (X + i * P, Y + j * P, P, P, P) for j in range(N) for i in range(N) if q[j][i]))

def banner(t):
    return '\n'.join(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 167" width="760" height="167" role="img" aria-label="%s, ko-fi.com/martinfilip"><rect width="760" height="167" rx="14" fill="#161b26"/>' % t['label'],
        text(t['title'], 28, 48, 27, '#ffb21e', 700), text(t['sub'], 28, 76, 17, '#c5d2e0', 500),
        '<rect x="22" y="98" width="548" height="46" rx="8" fill="#ffb21e"/>', cup(32, 107, 1.2, '#101318'),
        text(t['button'], 70, 129, 21, '#101318', 700), text('ko-fi.com/martinfilip', 534, 129, 19, '#101318', 600, True),
        '<path d="M546 113l8 8-8 8" fill="none" stroke="#101318" stroke-width="3"/>', QR, '</svg>'])

def button(t):  # samostatné tlačítko (stejná žlutá lišta jako v banneru)
    return '\n'.join(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 56" width="360" height="56" role="img" aria-label="%s">' % t['wide'],
        '<rect width="360" height="56" rx="10" fill="#ffb21e"/>', cup(14, 14, 1.2, '#101318'),
        text(t['wide'], 52, 36, 21, '#101318', 700), '<path d="M330 20l8 8-8 8" fill="none" stroke="#101318" stroke-width="3"/>', '</svg>'])

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = {'docs/img/kofi.svg': banner(LANG['en']), 'docs/img/kofi-cs.svg': banner(LANG['cs']),
       'docs/img/kofi-button.svg': button(LANG['en']), 'docs/img/kofi-button-cs.svg': button(LANG['cs']),
       'app/kofi.svg': banner(LANG['cs']), 'app/kofi-en.svg': banner(LANG['en']),
       'app/kofi-button.svg': button(LANG['cs']), 'app/kofi-button-en.svg': button(LANG['en'])}
for p, svg in OUT.items():
    os.makedirs(os.path.dirname(os.path.join(root, p)), exist_ok=True)
    open(os.path.join(root, p), 'w').write(svg)
    print(p, len(svg) >> 10, 'KB')
