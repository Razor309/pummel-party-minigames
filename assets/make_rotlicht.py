"""Zugefrorener Kanal mit Eule für „Eulenblick“: Modelle und Töne, alles selbst gemacht. Nutzt die Werkzeuge aus make_assets.py. Ursprung = Mitte unten, Front = +Z."""
import math, os, types, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = open(os.path.join(HERE, 'make_assets.py'), encoding='utf-8').read()
A = types.ModuleType('werkzeuge'); A.__file__ = os.path.join(HERE, 'make_assets.py'); exec(SRC[:SRC.index("\npalette(); hen(")], A.__dict__)
M, OUT = A.M, A.OUT
A.PAL = dict(ziegel=(168,84,62), ziegel2=(140,66,50), ziegel3=(190,104,76), stein=(196,188,176), stein2=(158,150,142), schnee=(244,248,252), schnee2=(214,228,240), riss=(150,200,220), riss2=(206,236,246), fleck=(52,66,84), fleck2=(78,98,120),
             holz=(168,112,64), holz2=(122,78,44), holz3=(202,146,88), eisen=(52,56,68), eisen2=(82,88,102), rot=(214,44,48), blau=(52,96,140), gruen=(62,120,96), creme=(238,220,184), senf=(214,166,72), dach=(78,72,88), dach2=(98,90,106),
             feder=(118,88,70), feder2=(86,62,52), feder3=(158,124,98), brust=(226,204,170), schnabel=(236,166,48), auge=(38,32,40), fenster=(70,82,104), tuer=(74,52,44), weiss=(250,250,250))
A.NAMES = list(A.PAL); N = A.N
im = Image.new('RGB', (N*16, N*16), (255,0,255))
for i, n in enumerate(A.NAMES): im.paste(A.PAL[n], ((i%N)*16, (i//N)*16, (i%N)*16+16, (i//N)*16+16))
im.save(f'{OUT}/el_palette.png'); r = np.random.default_rng(5)

# Kaimauer: 8 lang (X), 3 hoch, Vorderseite bei z = 0, geht nach -Z. Mauerkrone mit Schnee
def mauer(name, seed):
    q = np.random.default_rng(seed); m = M(); m.box((8, 2.7, .9), 'ziegel', (0, 1.35, -.5)); m.box((8, .3, 1.2), 'stein', (0, 2.85, -.5)); m.box((8, .3, .3), 'stein2', (0, .15, .02)); m.box((7.9, .12, 1.1), 'schnee', (0, 3.05, -.5))
    for y in range(8):
        for x in range(10):
            if q.random() < .3: m.box((.7, .27, .06), ('ziegel2', 'ziegel3')[int(q.integers(0, 2))], (-3.6+x*.8+(y % 2)*.4-.2, .5+y*.3, -.05))
    m.box((.5, 2.7, .3), 'ziegel2', (-3.75, 1.35, -.05)); m.save(name)
mauer('el_mauer_1', 1); mauer('el_mauer_2', 2)

# Häuser: 7 breit, Front bei z = 0, Treppengiebel. Fenster getrennt, damit sie leuchten können
def haus(name, farbe, h, giebel, seed):
    q = np.random.default_rng(seed); m = M(); l = M(); m.box((6.9, h, 5), farbe, (0, h/2, -2.5)); m.box((7, .25, 5.1), 'stein', (0, h, -2.5))
    k = 4 if giebel else 0
    for i in range(k): m.box((6.4-i*1.5, .85, .5), farbe, (0, h+.5+i*.85, -.25)); m.box((6.5-i*1.5, .1, .6), 'schnee', (0, h+.96+i*.85, -.25))
    if giebel: [m.box((3.9, .2, 4.8), ('dach', 'dach2')[s > 0], (s*1.5, h+1.7, -2.7), (0, 0, -s*48)) for s in (-1, 1)]
    else: m.box((7, 1.7, 5), 'dach', (0, h+.95, -2.5), taper=.62); m.box((4.3, .14, 3.1), 'schnee', (0, h+1.85, -2.5))
    for y in range(int((h-3.6)/2.1)):
        for x in (-2.1, 0, 2.1):
            c = (x, 4.7+y*2.1, 0); m.box((1.15, 1.5, .12), 'weiss', c); (l if q.random() < .6 else m).box((.95, 1.3, .16), 'creme', c); m.box((.07, 1.3, .2), 'weiss', c); m.box((.95, .07, .2), 'weiss', c); m.box((1.3, .12, .3), 'schnee', (x, c[1]-.8, .1))
    m.box((.9, 1.4, .9), 'ziegel2', (2.2, h+2.1, -3.2)); m.box((1, .12, 1), 'schnee', (2.2, h+2.85, -3.2)); m.save(name); l.save(name+'_licht')
haus('el_haus_1', 'senf', 9, True, 1); haus('el_haus_2', 'blau', 11, True, 2); haus('el_haus_3', 'ziegel3', 9.5, False, 3); haus('el_haus_4', 'gruen', 10.5, True, 4)

# Brücke über dem Ziel: Spannweite 16 (X), Bogenunterkante in der Mitte 5,4, Gehweg oben 7,2, Tiefe 3
m = M(); k = 18
for i in range(k):
    a, b = -8+16*i/k, -8+16*(i+1)/k; u = lambda x: 2.4+3*math.sqrt(max(0, 1-(x/8.4)**2)); x = (a+b)/2; y = u(x)
    m.box((16/k+.01, 6.9-y, 2.8), 'ziegel', (x, (6.9+y)/2, 0)); [m.box((16/k*.94, .5, .1), 'stein', (x, y+.3, s*1.42), (0, 0, math.degrees(math.atan2(u(b)-u(a), b-a)))) for s in (-1, 1)]
for s in (-1, 1): m.box((1.6, 7, 3.2), 'ziegel2', (s*8.7, 3.5, 0)); m.box((1.9, .4, 3.5), 'stein', (s*8.7, 7.1, 0)); m.box((19, .8, .3), 'stein', (0, 7.5, s*1.35)); m.box((19, .12, .4), 'schnee', (0, 7.95, s*1.35))
m.box((19, .3, 3), 'stein2', (0, 7.05, 0)); m.save('el_bruecke')

# Eule: 5 hoch, sitzt. Kopf eigenes Modell, Drehpunkt im Hals (Ursprung des Kopfes), Blick nach +Z
m = M(); m.ell((1.35, 1.75, 1.15), 'feder', (0, 1.75, 0), seg=14, ring=10); m.ell((1.0, 1.35, .55), 'brust', (0, 1.55, .72), seg=12, ring=8)
for y in range(4):
    for x in range(-1-(y % 2 == 0), 2+(y % 2 == 0)): m.box((.26, .16, .1), 'feder3', ((x+(.0 if y % 2 else 0))*.38, .75+y*.42, 1.24-abs(x)*.08-abs(y-2)*.05), (0, 0, 45))
for s in (-1, 1):
    m.ell((.42, 1.5, .95), 'feder2', (s*1.2, 1.7, -.1), (0, 0, s*8), seg=10, ring=8); m.cone(.3, .1, 1.1, 'feder2', (s*1.28, .3, -.6), (-35, 0, 0), 6)
    for t in (-.2, 0, .2): m.box((.14, .16, .5), 'schnabel', (s*.55+t, .08, .95))
m.box((1.1, .16, 1.3), 'feder2', (0, .5, -1.3), (-30, 0, 0)); m.save('el_eule_koerper')
m = M(); m.ell((1.3, 1.0, 1.1), 'feder', (0, .85, 0), seg=14, ring=9); m.ell((1.0, .7, .3), 'brust', (0, .82, .88), seg=14, ring=8)
for s in (-1, 1): m.cone(.62, .62, .14, 'feder3', (s*.52, .95, 1.02), (90, 0, 0), 16); m.cone(.46, .46, .14, 'auge', (s*.52, .95, 1.08), (90, 0, 0), 16); m.cone(.34, .02, .95, 'feder2', (s*.8, 1.45, .1), (0, 0, -s*24), 6); m.box((.8, .16, .3), 'feder2', (s*.55, 1.5, 1.05), (0, 0, s*18))
m.cone(.2, .02, .55, 'schnabel', (0, .75, 1.15), (150, 0, 0), 6); m.save('el_eule_kopf')
m = M()   # Leuchtende Augen, nur wenn die Eule scharf schaut
for s in (-1, 1): m.cone(.4, .4, .06, 'weiss', (s*.52, .95, 1.2), (90, 0, 0), 18)
m.save('el_augen')

# Ampel: zwei Felder übereinander, je 2,4 breit. Oben Pfeil (Grün), unten Balken (Rot), Leuchtteile getrennt
m = M(); m.box((3, 5.8, .5), 'eisen', (0, 3.1, 0)); m.box((3.3, .25, .9), 'eisen2', (0, 6.1, .1)); m.box((3.2, .14, .9), 'schnee', (0, 6.28, .1)); [m.box((2.5, 2.5, .1), 'eisen2', (0, y, .26)) for y in (4.5, 1.7)]; m.box((.5, .4, .5), 'eisen2', (0, .1, 0)); m.save('el_ampel')
m = M(); m.box((.6, 1.2, .12), 'weiss', (0, 4.0, .36)); m.add([(-1, 4.5, .3), (1, 4.5, .3), (0, 5.6, .3), (-1, 4.5, .42), (1, 4.5, .42), (0, 5.6, .42)], [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], 'weiss'); m.save('el_pfeil')
m = M(); m.box((2.1, .75, .12), 'weiss', (0, 1.7, .36)); m.save('el_balken')

# Hindernisse, alle genau 1,2 hoch, Maße = Kollision in lib/rotlicht-arena.mjs
m = M(); m.box((1.5, 1.1, 1.5), 'holz', (0, .55, 0)); m.box((1.6, .1, 1.6), 'schnee', (0, 1.15, 0))
for s in (-1, 1):
    for y in (.12, .98): m.box((1.6, .18, .08), 'holz2', (0, y, s*.76)); m.box((.08, .18, 1.6), 'holz2', (s*.76, y, 0))
    m.box((1.75, .16, .06), 'holz2', (0, .55, s*.76), (0, 0, 32)); m.box((.06, .16, 1.75), 'holz2', (s*.76, .55, 0), (32, 0, 0)); [m.box((.14, 1.1, .14), 'holz2', (s*.73, .55, t*.73)) for t in (-1, 1)]
m.save('el_kiste')
def boot(name, c):
    m = M(); v = [(-2, 1.2, 0), (-1.2, 1.05, .8), (1.2, 1.05, .8), (2, 1.2, 0), (1.2, 1.05, -.8), (-1.2, 1.05, -.8), (-1.6, 0, 0), (-1.0, 0, .55), (1.0, 0, .55), (1.6, 0, 0), (1.0, 0, -.55), (-1.0, 0, -.55)]
    m.add(v, [(i, (i+1) % 6, 6+(i+1) % 6, 6+i) for i in range(6)] + [(6, 7, 8, 9, 10, 11)], c); w = [(x*.88, 1.0, z*.84) for x, y, z in v[:6]]; m.add(w+[(x*.9, .9, z*.9) for x, y, z in w], [(0, 1, 2, 3, 4, 5)] + [(i, (i+1) % 6, 6+(i+1) % 6, 6+i) for i in range(6)], 'schnee')
    for i in range(6): p, q = np.array(v[i]), np.array(v[(i+1) % 6]); d = q-p; n = np.linalg.norm(d); m.box((n, .1, .12), 'holz3', tuple((p+q)/2-[0, .05, 0]), (0, math.degrees(math.atan2(-d[2], d[0])), math.degrees(math.asin(d[1]/n))))
    for x in (-.8, .6): m.box((.3, .07, 1.4), 'holz2', (x, 1.04, 0))
    m.box((4.2, .05, 1.9), 'riss2', (0, .02, 0)); m.save(name)
boot('el_boot_1', 'rot'); boot('el_boot_2', 'blau')
m = M()   # Schneeblock 2,4 x 1,2 x 1,2 aus groben Blöcken
for y in range(3):
    for x in range(3+(y % 2)): w = .8 if not y % 2 else (.4 if x in (0, 3) else .8); cx = (-.8+x*.8) if not y % 2 else (-1.0, -.4, .4, 1.0)[x]; m.box((w-.03, .385, 1.16+.04*((x+y) % 2)), ('schnee', 'schnee2')[(x+y) % 2], (cx, .2+y*.4, 0))
m.save('el_schneeblock')
m = M()   # Sperre an der Engstelle, 5 breit, 1,2 hoch, 1 tief
m.box((5, .9, .8), 'stein2', (0, .45, 0)); m.box((5, .2, 1), 'stein', (0, 1.0, 0)); m.box((4.9, .1, .9), 'schnee', (0, 1.15, 0)); [m.box((.12, .7, .84), 'ziegel2', (x, .45, 0)) for x in (-1.6, 0, 1.6)]; m.save('el_sperre')

# Eis: Zeichnung auf der Fläche, 16 x 30, dreimal hintereinander. Flach auf y = 0
m = M()
for i in range(26):
    x, z, a = r.uniform(-7.5, 7.5), r.uniform(-14.5, 14.5), r.uniform(0, 180)
    for j in range(int(r.integers(2, 5))):
        L = r.uniform(.7, 2.0); x2, z2 = x+L*math.sin(math.radians(a)), z+L*math.cos(math.radians(a))
        if abs(x2) < 7.8 and abs(z2) < 14.8: m.box((.05, .012, L), 'riss', ((x+x2)/2, .006, (z+z2)/2), (0, a, 0))
        x, z = x2, z2; a += r.uniform(-50, 50)
for i in range(9): m.cone(1, 1, .008, 'riss2', (r.uniform(-6, 6), 0, r.uniform(-13, 13)), seg=9)
m.save('el_eis')
m = M()   # Ziellinie: 16 breit, 0,6 tief
m.box((16, .02, .6), 'rot', (0, .01, .3)); [m.box((.5, .024, .1), 'weiss', (-7.5+i, .012, .3)) for i in range(16)]; m.save('el_ziellinie')
m = M(); v = [(.62*(1+.35*((i*7) % 5-2)/2)*math.cos(2*math.pi*i/14), 0, .62*(1+.35*((i*7) % 5-2)/2)*math.sin(2*math.pi*i/14)) for i in range(14)]   # Fleck im Eis
for s, y, c in ((1, .022, 'fleck2'), (.62, .03, 'fleck')): m.f.append(([np.array((p[0]*s, y, p[2]*s)) for p in v][::-1], c))
m.save('el_fleck')
m = M(); m.ell((1, 1, 1), 'schnee', (0, 0, 0), seg=10, ring=7); m.save('el_wolke')
m = M(); m.cone(.5, .5, 9, 'weiss', (0, 0, 0), seg=12); m.save('el_strahl')
m = M(); m.box((.12, 3, .12), 'eisen', (0, 1.5, 0)); m.box((.5, .08, .5), 'eisen', (0, 3.6, 0), taper=.3); m.box((.3, .06, .3), 'eisen', (0, 3.02, 0)); m.box((.4, .06, .4), 'schnee', (0, 3.66, 0)); m.save('el_laterne')
m = M(); m.box((.26, .5, .26), 'creme', (0, 3.3, 0)); m.save('el_laterne_licht')

# Töne
wav, T, lp, sweep, SR = A.wav, A.T, A.lp, A.sweep, A.SR; q = np.random.default_rng(31)
def zupf(f, d, k=9): t = T(d); return (np.sin(2*np.pi*f*t)+.45*np.sin(4*np.pi*f*t)*np.exp(-t*6)+.2*np.sin(6*np.pi*f*t)*np.exp(-t*12))*np.exp(-t*k)*np.clip(t*400, 0, 1)
def lege(x, y, t0): i = int(t0*SR); y = y[:max(0, len(x)-i)]; x[i:i+len(y)] += y
# Grün: zwei helle Töne aufwärts, dahinter 4,4 s laufende Musik. Die Tonquelle geht mit dem grünen Licht aus, also ist bei Rot sofort Ruhe
x = np.zeros(int(4.9*SR)); lege(x, 1.0*zupf(880, .4, 7), 0); lege(x, 1.1*zupf(1320, .7, 5), .16)
F = lambda n: 440*2**((n-69)/12); melodie = [69, 72, 76, 72, 74, 77, 81, 77, 71, 74, 79, 74, 76, 79, 83, 79]
for i in range(32): lege(x, (.3 if i % 4 else .42)*zupf(F(melodie[i % 16]), .3, 13), .55+i*.135)
for i in range(16): lege(x, .42*zupf(F([45, 50, 43, 52][(i//4) % 4]), .35, 8), .55+i*.27)
wav('el_gruen', x)
# Rot: tiefer Eulenruf abwärts, 0,7 s
t = T(.75); f = 330-110*np.clip(t/.7, 0, 1); h = np.where(t < .16, np.sin(np.pi*np.clip(t/.16, 0, 1)), np.where(t > .22, np.sin(np.pi*np.clip((t-.22)/.5, 0, 1))**.6, 0)); n = lp(q.normal(size=len(t)), .08)
wav('el_rot', np.tanh(2.2*(sweep(f)+.5*sweep(2*f)+.22*sweep(3*f)+.35*sweep(f/2)+.5*n)*h))
t = T(.09); wav('el_klick', np.sin(2*np.pi*2100*t)*np.exp(-t*90)+.5*np.sin(2*np.pi*3300*t)*np.exp(-t*130))
# Erwischt: Knall, danach Flügelschlag
t = T(.95); n = q.normal(size=len(t)); s = n-lp(n, .25); fl = sum(np.exp(-((t-c)/.03)**2)*g for c, g in ((.25, .8), (.4, .65), (.55, .5), (.7, .35)))
wav('el_erwischt', 1.2*np.sin(2*np.pi*(95-40*t)*t)*np.exp(-t*9)+.9*lp(n, .4)*np.exp(-t*22)+.55*lp(s, .3)*fl)
t = T(1.6); wav('el_ziel', sum(a*np.sin(2*np.pi*784*k*t)*np.exp(-t*d) for k, a, d in ((1, 1, 2.6), (2.01, .6, 3.6), (2.76, .5, 5), (5.4, .25, 9), (.5, .4, 2)))*np.clip(t*600, 0, 1))
t = T(.22); n = q.normal(size=len(t)); wav('el_stoss', np.sin(2*np.pi*(150-200*t)*t)*np.exp(-t*24)+.6*lp(n, .3)*np.exp(-t*45))
# Wind mit leisem Knacken im Eis, 8 s, Anfang und Ende überblendet, damit die Schleife nicht springt
d, u = 8, 1; n = lp(lp(q.normal(size=int((d+u)*SR)), .03), .03); t = np.arange(len(n))/SR; n = n/np.abs(n).max()*(.6+.4*np.sin(2*np.pi*t/4)); k = int(u*SR); g = np.linspace(0, 1, k); w = n[:d*SR].copy(); w[:k] = n[:k]*g+n[d*SR:d*SR+k]*(1-g)
for c in (1.7, 4.1, 6.3): lege(w, .35*np.sin(2*np.pi*(900+300*np.exp(-T(.12)*60))*T(.12))*np.exp(-T(.12)*45), c)
wav('el_wind', w); print(len(A.NAMES), 'Farben')
