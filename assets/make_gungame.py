"""Heller Hof und sieben Waffen für „Waffenleiter“ (Gun Game). Alles selbst gemacht. Nutzt die Werkzeuge aus make_assets.py.
Waffen: Griff im Ursprung, Lauf nach +Z, Umriss und Akzentfarbe je Waffe verschieden, damit man sie von weitem erkennt. Blöcke füllen ihre Kollision (Quader) genau aus."""
import os, types, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = open(os.path.join(HERE, 'make_assets.py'), encoding='utf-8').read()
A = types.ModuleType('werkzeuge'); A.__file__ = os.path.join(HERE, 'make_assets.py'); exec(SRC[:SRC.index("\npalette(); hen(")], A.__dict__)
M, OUT = A.M, A.OUT
A.PAL = dict(holz=(206,160,104), holz2=(178,130,80), holz3=(150,106,64), weiss=(240,240,234), weiss2=(214,216,214), sand=(222,206,172), sand2=(208,190,154), fuge=(190,172,138), tuerkis=(48,186,180), tuerkis2=(34,146,144), gelb=(250,204,64), gelb2=(222,168,40), seil=(120,92,60),
             stahl=(176,184,196), stahl2=(118,126,140), dunkel=(56,60,72), schaft=(156,92,48), schaft2=(120,68,36), rot=(226,72,58), blau=(58,122,214), blau2=(38,86,160), gruen=(96,164,84), gruen2=(66,126,62), lila=(140,92,214), leucht=(110,250,230), gold=(255,204,56), gold2=(226,160,30), griff=(74,50,110),
             laub=(118,178,92), laub2=(94,152,76), stamm=(136,102,72), dach=(222,120,88), dach2=(196,98,72), wand=(246,232,206), glas=(150,204,232), wiese=(158,200,118))
A.NAMES = list(A.PAL); N = A.N; assert len(A.NAMES) <= N*N
im = Image.new('RGB', (N*16, N*16), (255,0,255))
for i, n in enumerate(A.NAMES): im.paste(A.PAL[n], ((i%N)*16, (i//N)*16, (i%N)*16+16, (i//N)*16+16))
im.save(f'{OUT}/gg_palette.png')

# ---- Hof
H = 2.6
def kiste(m, x, y, z, w, h, d, farbe):
    e = .045; m.box((w-2*e, h-2*e, d-2*e), farbe, (x, y+h/2, z)); b = .13
    for s in (-1, 1):
        for q in (-1, 1):
            m.box((w-.02, b, e), 'holz', (x, y+h/2+q*(h/2-b/2-.01), z+s*(d/2-e/2-.01))); m.box((b, h-.02, e), 'holz', (x+q*(w/2-b/2-.01), y+h/2, z+s*(d/2-e/2-.012)))
            m.box((e, b, d-.02), 'holz', (x+s*(w/2-e/2-.01), y+h/2+q*(h/2-b/2-.01), z)); m.box((e, h-.02, b), 'holz', (x+s*(w/2-e/2-.012), y+h/2, z+q*(d/2-b/2-.01)))
def stapel(name, w, plane, von, bis, seed):
    """w x 2,5 x 2,6 aus Kisten, darüber eine Plane von x=von bis x=bis (Anteile der Breite)"""
    m = M(); r = np.random.default_rng(seed); k = round(w/1.5); cw = w/k
    for i in range(k):
        for y in range(2):
            for z in (-.625, .625): kiste(m, -w/2+cw*(i+.5), y*H/2, z, cw, H/2, 1.25, ('holz2', 'holz3')[int(r.random() < .35)])
    a, b = -w/2+von*w, -w/2+bis*w; c, l = (a+b)/2, b-a; f, f2 = plane, plane+'2'
    m.box((l, .03, 2.5), f, (c, H-.015, 0))
    for s in (-1, 1):
        for i in range(max(2, round(l/.5))):   # Faltenwurf: Bahnen verschieden lang
            q = l/max(2, round(l/.5)); t = .75+.28*((i*7+seed) % 3)/2; m.box((q*.98, t, .02), (f, f2)[i % 2], (a+q*(i+.5), H-t/2, s*1.239))
        if von == 0 and s < 0 or bis == 1 and s > 0: m.box((.02, .85, 2.46), f, (s*(w/2-.011), H-.425, 0))
    for x in (a+.2, b-.2):
        for s in (-1, 1): m.box((.04, 1.9, .012), 'seil', (x, H-.95, s*1.243))
    m.save(name)
for i, f in enumerate(('tuerkis', 'gelb')): stapel('gg_kisten_'+f, 6, f, (.0, .45)[i], (.55, 1)[i], 3+i); stapel('gg_halb_'+f, 3, f, 0, 1, 5+i)

m = M()   # Zaun: 3 breit, 0,4 tief, 2,6 hoch, blickdicht, weiße Latten
m.box((3, .22, .4), 'fuge', (0, .11, 0))
for i in range(10): m.box((.27, H-.32+.1*(i % 2), .08), ('weiss', 'weiss2')[i % 2], (-1.35+i*.3, .22+(H-.32+.1*(i % 2))/2, 0))
for y in (.7, 1.9):
    for s in (-1, 1): m.box((3, .14, .07), 'weiss', (0, y, s*.075))
for x in (-1.43, 1.43): m.box((.14, H, .3), 'weiss2', (x, H/2, 0))
m.save('gg_zaun')
m = M()   # Außenzaun, 6 lang, 3,4 hoch, Innenseite bei z = 0
m.box((6, 3.2, .1), 'weiss2', (0, 1.6, .2))
for i in range(15): m.box((.36, 3.1+.16*(i % 2), .06), ('weiss', 'weiss2')[i % 3 == 1], (-2.8+i*.4, (3.1+.16*(i % 2))/2, .12))
for y in (.6, 2.6): m.box((6, .16, .06), 'weiss', (0, y, .06))
m.box((6, .34, .04), 'tuerkis', (0, .17, .02)); m.box((.22, 3.4, .34), 'weiss', (-3, 1.7, .18)); m.box((.22, 3.4, .34), 'weiss', (3, 1.7, .18)); m.save('gg_mauer')
m = M()   # Boden 24 x 24, Oberkante y = 0: helle Platten
m.box((24.8, .3, 24.8), 'sand', (0, -.15, 0)); r = np.random.default_rng(8)
for i in range(12):
    for j in range(12):
        if r.random() < .3: m.box((1.94, .01, 1.94), 'sand2', (-11+2*i, .001, -11+2*j))
for i in range(11): m.box((.05, .01, 24), 'fuge', (-10+2*i, .002, 0)); m.box((24, .01, .05), 'fuge', (0, .002, -10+2*i))
m.save('gg_boden')
m = M()   # Horizont: Häuschen und Bäume, 50 breit
r = np.random.default_rng(12)
for i in range(6):
    x = -22+i*8.8; h = float(r.uniform(3, 4.6)); m.box((5.4, h, 4), 'wand', (x, h/2, 0)); c = ('dach', 'dach2')[i % 2]
    for s in (-1, 1): m.box((5.8, .25, 3.1), c, (x, h+.95, s*1.2), (s*40, 0, 0))
    m.box((5.2, 1.7, 1.6), 'wand', (x, h+.7, 0))
    for q in (-1.5, 0, 1.5): m.box((.9, 1, .08), 'glas', (x+q, h*.62, -2.02))
    for q in range(2):
        t = float(r.uniform(.8, 1.3)); z = -4-3*q; m.cone(.25, .2, 2.2*t, 'stamm', (x+4.2, 0, z), seg=6); m.ell((1.7*t, 1.9*t, 1.7*t), ('laub', 'laub2')[q], (x+4.2, 3.4*t, z), seg=8, ring=6)
m.save('gg_horizont')

# ---- Waffen
def lauf(m, r, l, c, z, y=.1, x=0, seg=8): m.cone(r, r, l, c, (x, y, z), (90, 0, 0), seg)
def griff(m, c, z=0, h=.17): m.box((.05, h, .08), c, (0, -.03, z), (-14, 0, 0))
def buegel(m, z=.07): m.box((.014, .01, .09), 'dunkel', (0, 0, z)); m.box((.014, .05, .01), 'dunkel', (0, .022, z+.045))

m = M()   # 1 Pistole: klein, blau
m.box((.058, .08, .32), 'stahl', (0, .11, .09)); m.box((.06, .022, .28), 'blau', (0, .09, .09)); m.box((.05, .04, .28), 'dunkel', (0, .055, .08)); griff(m, 'blau2'); buegel(m)
lauf(m, .018, .03, 'dunkel', .25, .115); m.box((.014, .02, .02), 'blau', (0, .158, .23)); m.box((.034, .016, .02), 'dunkel', (0, .156, -.05)); m.save('gg_waffe1')
m = M()   # 2 Doppelflinte: zwei dicke Läufe, Holz, rot
for s in (-1, 1): lauf(m, .036, .62, 'stahl', .1, .12, s*.037, 10); lauf(m, .026, .012, 'dunkel', .715, .12, s*.037, 10)
m.box((.1, .11, .18), 'dunkel', (0, .1, .06)); m.box((.1, .06, .26), 'schaft', (0, .065, .32)); m.box((.13, .03, .04), 'rot', (0, .12, .5)); griff(m, 'schaft2'); buegel(m); m.box((.06, .12, .3), 'schaft', (0, .05, -.17), (-12, 0, 0)); m.box((.064, .15, .03), 'rot', (0, .015, -.32), (-12, 0, 0)); m.save('gg_waffe2')
m = M()   # 3 Maschinenpistole: kantig, langes gerades Magazin, gelb
m.box((.075, .12, .36), 'dunkel', (0, .12, .1)); m.box((.078, .035, .3), 'gelb', (0, .15, .1)); lauf(m, .024, .14, 'stahl2', .28, .12); m.box((.045, .34, .07), 'gelb', (0, -.09, .19)); m.box((.05, .03, .075), 'gelb2', (0, -.26, .19)); griff(m, 'dunkel', -.01); buegel(m, .06)
for s in (-1, 1): m.box((.012, .016, .2), 'stahl2', (s*.03, .14, -.17))
m.box((.075, .12, .018), 'stahl2', (0, .1, -.27)); m.box((.02, .04, .03), 'dunkel', (0, .2, .22)); m.save('gg_waffe3')
m = M()   # 4 Gewehr: lang, krummes Magazin, Tragegriff, grün
m.box((.075, .12, .42), 'gruen2', (0, .11, .1)); m.box((.085, .085, .3), 'gruen', (0, .11, .44)); lauf(m, .017, .26, 'stahl2', .58, .115); lauf(m, .028, .06, 'dunkel', .8, .115)
for i in range(4): m.box((.042, .075, .085), 'dunkel', (0, .03-i*.06, .2+i*i*.009), (-6-i*8, 0, 0))
m.box((.03, .025, .24), 'dunkel', (0, .225, .08)); m.box((.03, .06, .025), 'dunkel', (0, .19, -.02)); m.box((.03, .06, .025), 'dunkel', (0, .19, .18)); griff(m, 'dunkel'); buegel(m); m.box((.055, .11, .3), 'gruen', (0, .075, -.25)); m.box((.06, .17, .03), 'dunkel', (0, .055, -.41)); m.save('gg_waffe4')
m = M()   # 5 Scharfschützengewehr: sehr lang und dünn, großes Zielfernrohr, Zweibein, weiß und lila
m.box((.06, .09, .5), 'weiss', (0, .1, .12)); m.box((.05, .05, .4), 'weiss2', (0, .09, .5)); lauf(m, .017, .62, 'dunkel', .6, .11); m.box((.06, .06, .1), 'lila', (0, .11, 1.22)); lauf(m, .036, .3, 'lila', .02, .23, seg=10); lauf(m, .055, .07, 'dunkel', .3, .23, seg=10); lauf(m, .046, .012, 'glas', .365, .23, seg=10); lauf(m, .046, .05, 'dunkel', -.02, .23, seg=10)
for z in (.08, .24): m.box((.02, .06, .03), 'dunkel', (0, .17, z))
for s in (-1, 1): m.box((.014, .26, .014), 'dunkel', (s*.07, -.02, .66), (0, 0, s*28))
griff(m, 'dunkel'); buegel(m); m.box((.05, .1, .34), 'weiss', (0, .06, -.25), (-6, 0, 0)); m.box((.05, .04, .16), 'lila', (0, .115, -.24)); m.box((.056, .16, .03), 'dunkel', (0, .03, -.42)); m.save('gg_waffe5')
m = M()   # 6 Strahler: dicker runder Körper, leuchtende Ringe, Gabel vorn
lauf(m, .085, .34, 'weiss2', -.08, .13, seg=12); lauf(m, .06, .16, 'tuerkis2', .26, .13, seg=12)
for z in (.0, .09, .18): lauf(m, .098, .035, 'leucht', z, .13, seg=12)
lauf(m, .045, .1, 'leucht', .42, .13, seg=10)
for s in (-1, 1): m.box((.03, .05, .3), 'stahl2', (s*.085, .13, .46)); m.box((.03, .05, .06), 'leucht', (s*.075, .13, .63))
m.ell((.09, .1, .12), 'leucht', (0, .13, -.12), seg=10, ring=6); m.box((.05, .04, .3), 'tuerkis2', (0, .025, .08)); griff(m, 'tuerkis2'); buegel(m, .06); m.save('gg_waffe6')
m = M()   # 7 goldenes Messer: breite Klinge
m.box((.045, .055, .17), 'griff', (0, 0, 0)); m.box((.055, .065, .03), 'gold2', (0, 0, -.095)); m.box((.05, .17, .03), 'gold2', (0, 0, .095)); m.box((.016, .085, .34), 'gold', (0, .0, .28)); m.box((.02, .02, .3), 'gold2', (0, .012, .27)); m.box((.014, .06, .1), 'gold', (0, -.012, .47)); m.box((.012, .032, .07), 'gold', (0, -.024, .54)); m.save('gg_waffe7')
print(len(A.NAMES), 'Farben')
