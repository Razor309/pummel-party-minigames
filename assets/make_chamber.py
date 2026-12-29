"""Containerhof bei Nacht für „One in the Chamber“: Modelle und Töne, alles selbst gemacht. Nutzt die Werkzeuge aus make_assets.py. Ursprung = Mitte unten, Front der Waffen = +Z."""
import math, os, types, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = open(os.path.join(HERE, 'make_assets.py'), encoding='utf-8').read()
A = types.ModuleType('werkzeuge'); A.__file__ = os.path.join(HERE, 'make_assets.py'); exec(SRC[:SRC.index("\npalette(); hen(")], A.__dict__)
M, OUT = A.M, A.OUT
# Matte Umgebung, wenige kräftige Farben an den Containern
A.PAL = dict(rot=(176,58,48), rot2=(132,40,36), gelb=(206,158,44), gelb2=(156,114,30), blau=(48,96,158), blau2=(34,68,116), gruen=(62,128,84), gruen2=(42,92,60), beton=(120,122,128), beton2=(92,94,102), teer=(58,60,68), teer2=(72,74,82), linie=(190,184,160),
             stahl=(112,118,130), stahl2=(74,80,92), dunkel=(30,32,40), holz=(140,102,64), holz2=(106,76,48), griff=(52,40,34), klinge=(196,202,210), messing=(190,150,60), warn=(230,130,40), hell=(255,236,190), fern=(40,44,62), fern2=(52,56,78))
A.NAMES = list(A.PAL); N = A.N
im = Image.new('RGB', (N*16, N*16), (255,0,255))
for i, n in enumerate(A.NAMES): im.paste(A.PAL[n], ((i%N)*16, (i//N)*16, (i%N)*16+16, (i//N)*16+16))
im.save(f'{OUT}/oc_palette.png')

H = 2.6
def container(name, w, c, c2, d=2.5):
    """Wellblech aus Rippen, innerhalb von w x d x H, damit die Kollision als Quader genau passt"""
    m = M(); e = .05; m.box((w-2*e, H-.1, d-2*e), c2, (0, H/2, 0))
    k = round(w/.3)
    for i in range(k):
        x = -w/2+.12+(i+.5)*(w-.24)/k
        for s in (-1, 1): m.box(((w-.24)/k*.55, H-.36, e), c, (x, H/2, s*(d/2-e/2)))
    for s in (-1, 1):   # Rahmen
        for y in (.09, H-.09): m.box((w, .18, .1), c2, (0, y, s*(d/2-.05)))
        for y in (.09, H-.09): m.box((.1, .18, d), c2, (s*(w/2-.05), y, 0))
        for z in (-1, 1): m.box((.14, H, .14), c2, (s*(w/2-.07), H/2, z*(d/2-.07)))
    m.box((w, .06, d), c, (0, H-.03, 0))
    for z in (-.55, .55):   # Türen rechts, Rippen links
        m.box((.04, H-.4, 1.02), c, (w/2-.03, H/2, z)); m.cone(.03, .03, H-.4, 'stahl', (w/2-.01, .2, z*.5), seg=6); m.box((.03, .06, .3), 'stahl', (w/2-.01, 1.1, z*.6))
    for i in range(7): m.box((.04, H-.4, .18), c, (-w/2+.03, H/2, -.99+i*.33))
    m.save(name)
for f in ('rot', 'gelb', 'blau', 'gruen'): container('oc_container_'+f, 6, f, f+'2'); container('oc_halb_'+f, 3, f, f+'2')

m = M()   # Zaun: 3 breit, 0,4 tief, 2,6 hoch, blickdicht
m.box((3, .3, .4), 'beton', (0, .15, 0))
for i in range(10): m.box((.29, H-.3, .1), ('stahl2', 'stahl')[i % 2], (-1.35+i*.3, .3+(H-.3)/2, 0))
for x in (-1.45, 0, 1.45): m.box((.1, H, .26), 'dunkel', (x, H/2, 0))
m.box((3, .08, .2), 'warn', (0, H-.04, 0)); m.save('oc_zaun')

m = M()   # Außenmauer, 6 lang, 3,4 hoch, Innenseite bei z = 0
for i in range(2): m.box((2.96, 3.3, .4), 'beton', (-1.5+i*3, 1.65, .2))
m.box((6, 3.2, .3), 'beton2', (0, 1.6, .22)); m.box((6, .14, .5), 'beton2', (0, 3.37, .2)); m.box((6, .3, .02), 'linie', (0, 1.1, -.005)); m.save('oc_mauer')

m = M()   # Boden 24 x 24, Oberkante y = 0: Betonplatten und Fahrbahnmarkierung im Mittelgang
m.box((24.8, .3, 24.8), 'teer', (0, -.15, 0))
for i in range(8):
    for j in range(8):
        if (i*5+j*3) % 4 == 0: m.box((2.94, .01, 2.94), 'teer2', (-10.5+3*i, .001, -10.5+3*j))
for i in range(12): m.box((1.1, .012, .12), 'linie', (-11+2*i, .004, 0))
m.save('oc_boden')

m = M()   # Lichtmast am Rand
m.box((.5, .3, .5), 'beton', (0, .15, 0)); m.cone(.09, .06, 6.2, 'stahl2', (0, .3, 0), seg=8); m.box((.1, .1, 1.5), 'stahl2', (0, 6.45, .7)); m.box((.5, .14, .7), 'dunkel', (0, 6.42, 1.35)); m.save('oc_mast')
m = M(); m.box((.42, .04, .6), 'hell', (0, 6.33, 1.35)); m.save('oc_mast_licht')

m = M()   # Portalkran im Hintergrund, 26 breit, 17 hoch
for x in (-11, 11):
    for z in (-2, 2): m.box((.7, 15, .7), 'fern2', (x, 7.5, z))
    m.box((.6, .6, 4.6), 'fern2', (x, 14.8, 0)); m.box((.5, .5, 4.6), 'fern2', (x, 6, 0))
m.box((27, 1.1, 1.0), 'fern2', (0, 15.6, -1)); m.box((27, 1.1, 1.0), 'fern2', (0, 15.6, 1)); m.box((2.4, 1.6, 3), 'warn', (4, 14.6, 0))
for x in (3.2, 4.8): m.box((.08, 5, .08), 'dunkel', (x, 11.5, 0))
m.box((3, .4, 1.6), 'dunkel', (4, 9, 0)); m.save('oc_kran')
m = M()   # Containerstapel als Horizont
r = np.random.default_rng(11)
for i in range(9):
    for y in range(int(r.integers(1, 5))): m.box((5.9, 2.5, 2.4), ('fern', 'fern2')[(i+y) % 2] if r.random() < .8 else ('rot2', 'blau2', 'gruen2')[int(r.integers(0, 3))], (-24.5+i*6.1, 1.25+2.6*y, float(r.uniform(-.4, .4))))
m.save('oc_stapel')

m = M()   # Pistole: Griff im Ursprung, Lauf nach +Z, 0,3 lang, etwas größer als echt, damit man sie auf 15 m erkennt
m.box((.05, .07, .34), 'klinge', (0, .11, .1)); m.box((.053, .016, .3), 'warn', (0, .095, .1)); m.box((.044, .04, .3), 'dunkel', (0, .06, .09)); m.box((.046, .17, .075), 'griff', (0, -.03, -.02), (-14, 0, 0))
m.cone(.017, .017, .03, 'dunkel', (0, .115, .265), (90, 0, 0), 8); m.box((.012, .016, .02), 'warn', (0, .152, .25)); m.box((.03, .014, .02), 'dunkel', (0, .15, -.05))
for z in (-.045, -.025, -.005): m.box((.053, .05, .008), 'dunkel', (0, .115, z))
m.box((.012, .008, .07), 'dunkel', (0, .005, .055)); m.box((.012, .04, .008), 'dunkel', (0, .022, .09)); m.save('oc_pistole')
m = M()   # Messer in der linken Hand, nur Zierde
m.box((.032, .035, .13), 'griff', (0, 0, 0)); m.box((.05, .05, .014), 'messing', (0, 0, .07)); m.box((.008, .036, .17), 'klinge', (0, 0, .16)); m.box((.008, .022, .05), 'klinge', (0, -.006, .27), (12, 0, 0)); m.save('oc_messer')
m = M(); m.cone(.32, .32, 14, 'hell', (0, 0, 0), seg=16); m.save('oc_saeule')   # Aufklärer: Lichtsäule

wav, T, lp, sweep = A.wav, A.T, A.lp, A.sweep; rng = np.random.default_rng(23)
# Neue Kugel: heller Metallschlag, 0,3 s später ein leises Rauschen von 0,4 s (Abfolge wie im Original gemessen, Klang selbst gebaut)
t = T(.75); n = rng.normal(size=len(t)); kling = sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*k) for f, a, k in ((2350, 1, 26), (3720, .7, 34), (5480, .45, 46), (1180, .35, 40))) + .7*(n-lp(n, .3))*np.exp(-t*140)
s = np.clip((t-.3)/.4, 0, 1); wav('oc_kugel', kling + .16*(lp(n, .5)-lp(n, .08))*np.sin(np.pi*s)**2)
# Aufklärer: zwei weiche, fallende Pings
t = T(.9); wav('oc_aufklaerer', sum((t >= a)*np.sin(2*np.pi*(f-120*np.clip(t-a, 0, 1))*(t-a))*np.exp(-np.clip(t-a, 0, None)*7)*g for a, f, g in ((0, 1250, 1), (.22, 940, .6))))
print(len(A.NAMES), 'Farben')
