"""Bühnenteile für Slap Party 2 (Dach bei Nacht, Neon, Lichterketten). Nutzt die Werkzeuge aus make_assets.py, alles selbst gemacht. Front = -Z."""
import math, os, types, numpy as np
from PIL import Image
# make_assets.py erzeugt beim Import alle Dateien neu. Hier werden nur seine Werkzeuge gebraucht, also ohne die letzten Aufrufe laden.
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = open(os.path.join(HERE, 'make_assets.py'), encoding='utf-8').read()
A = types.ModuleType('werkzeuge'); A.__file__ = os.path.join(HERE, 'make_assets.py'); exec(SRC[:SRC.index("\npalette(); hen(")], A.__dict__)
M, OUT = A.M, A.OUT
# Eigene, gedecktere Farben: Der Hintergrund soll hinter den Figuren zurücktreten
A.PAL = dict(floor=(92,88,112), floor2=(78,74,98), trim=(168,150,150), trim2=(120,104,116), wall=(96,48,62), brick1=(116,58,68), brick2=(80,40,56), brick3=(134,74,74), dark=(30,28,44), steel=(96,104,124),
             steel2=(66,72,92), wood=(128,84,62), wood2=(98,62,50), rust=(142,78,56), copper=(70,122,120), glass=(52,60,92), red=(206,58,66), cream=(240,222,200), blue=(58,112,190), far1=(50,46,84), far2=(62,50,96), far3=(42,48,80))
A.NAMES = list(A.PAL); N = A.N
im = Image.new('RGB', (N*16, N*16), (255,0,255))
for i, n in enumerate(A.NAMES): im.paste(A.PAL[n], ((i%N)*16, (i//N)*16, (i%N)*16+16, (i//N)*16+16))
im.save(f'{OUT}/sp2_palette.png')
r = np.random.default_rng(4)

m = M()   # Dach: Lauffläche y=0, vorn z=-1, nach hinten bis z=5
m.box((16,.3,6),'floor',(0,-.15,2))
for i in range(8): m.box((.05,.02,6),'floor2',(-7+i*2,.0,2))
m.box((16.4,.34,.3),'trim',(0,-.15,-1.1)); m.box((16.2,.2,.24),'trim2',(0,-.42,-1.05)); m.box((15.5,9,5.6),'wall',(0,-5,2))
for i in range(20): m.box((.3,.22,.2),'trim2',(-7.6+i*.8,-.62,-.95))
for y in range(20):
    for x in range(20):
        if r.random() < .42: m.box((.7,.26,.05),('brick1','brick2','brick3','brick1')[int(r.integers(0,4))],(-7.4+x*.78+(y%2)*.39-.2,-1.0-y*.38,-.82))
for x in (-6,-2,2,6): m.box((1.7,2.1,.14),'trim',(x,-2.7,-.84)); m.box((2.0,.16,.3),'trim',(x,-3.8,-.9))
m.save('sp2_dach')
m = M()   # leuchtende Fenster dazu
for x in (-6,-2,2,6):
    for a in (-.38,.38):
        for b in (-.48,.48): m.box((.66,.84,.06),'cream',(x+a,-2.7+b,-.93))
m.save('sp2_dachfenster')

m = M()   # Aufbauten hinten auf dem Dach
for x,z in ((-6.3,3.2),(-4.7,3.2),(-6.3,4.6),(-4.7,4.6)): m.box((.14,2.4,.14),'steel2',(x,1.2,z))
m.box((2.0,.12,1.8),'steel2',(-5.5,2.4,3.9)); m.cone(1.0,.94,1.9,'wood',(-5.5,2.45,3.9),seg=14); m.cone(1.12,0,.8,'wood2',(-5.5,4.35,3.9),seg=14)
for y in (2.8,3.4,4.0): m.cone(1.03,1.03,.07,'steel2',(-5.5,y,3.9),seg=14)
m.box((2.6,2.5,1.8),'brick2',(5.4,1.25,4)); m.box((2.9,.18,2.1),'trim2',(5.4,2.58,4)); m.box((1.0,1.8,.1),'copper',(5.0,.9,3.08)); m.box((.1,.1,.1),'cream',(5.35,.9,3.0))
for x in (-2.4,1.9): m.box((1.4,1.0,1.1),'steel',(x,.55,3.8)); m.cone(.4,.4,.06,'dark',(x,.55,3.22),(-90,0,0),12); m.box((1.5,.08,1.2),'steel2',(x,1.08,3.8))
m.cone(.16,.16,1.5,'rust',(-.4,0,4.2),seg=8); m.cone(.26,.26,.12,'rust',(-.4,1.5,4.2),seg=8); m.cone(.12,.12,1.1,'rust',(.1,0,4.4),seg=8)
m.box((.06,3,.06),'steel2',(6.2,4.1,4.3))
for i in range(4): m.box((1.1-.2*i,.04,.04),'steel2',(6.2,4.4+.35*i,4.3))
for x in (-7.8,7.8): m.box((.12,5.6,.12),'steel2',(x,2.8,2.4))
m.save('sp2_aufbauten')

def kette(name, x0, x1, y, sag, z, n):   # Lichterkette: Kabel und Birnen getrennt, damit nur die Birnen leuchten
    c = M(); b = M(); P = [(x0+(x1-x0)*i/n, y-sag*4*(i/n)*(1-i/n), z) for i in range(n+1)]
    for p, q in zip(P, P[1:]):
        d = np.subtract(q, p); c.box((np.linalg.norm(d),.035,.035),'dark',tuple(np.add(p,q)/2),(0,0,math.degrees(math.atan2(d[1],d[0]))))
    for p in P[1:-1]: b.ell((.09,.12,.09),'cream',(p[0],p[1]-.13,p[2]),seg=8,ring=6)
    c.save(name+'_kabel'); b.save(name+'_birnen')
kette('sp2_kette', -7.8, 7.8, 5.5, .9, 2.4, 22)

for n,(w,a,b) in enumerate(((3.8,'red','cream'),(4.0,'blue','cream'))):   # Plattformen, Oberkante y=0
    m = M(); m.box((w,.16,1.9),'wood',(0,-.08,.1)); k = 12
    for i in range(6): m.box((w,.02,.03),'wood2',(0,.0,-.7+i*.32))
    for i in range(k):
        x = -w/2+(i+.5)*w/k; m.box((w/k,.3,.08),(a,b)[i%2],(x,-.27,-.9)); m.cone(w/k/2,w/k/2,.08,(a,b)[i%2],(x,-.42,-.94),(90,0,0),12)
    m.box((w+.1,.1,.14),'trim',(0,-.07,-.9))
    for x in (-w/2+.1,w/2-.1): m.box((.1,.1,1.0),'steel2',(x,-.22,.4))
    m.save(f'sp2_markise_{n+1}')
m = M(); m.box((3.7,.05,.05),'cream',(0,-.6,-.86)); m.save('sp2_neonleiste')

# Neonschrift aus Strichen
L = dict(S=[(1,1,0,1),(0,1,0,.5),(0,.5,1,.5),(1,.5,1,0),(1,0,0,0)], L=[(0,1,0,0),(0,0,1,0)], A=[(0,0,.5,1),(.5,1,1,0),(.22,.4,.78,.4)], P=[(0,0,0,1),(0,1,1,1),(1,1,1,.5),(1,.5,0,.5)],
         R=[(0,0,0,1),(0,1,1,1),(1,1,1,.5),(1,.5,0,.5),(.4,.5,1,0)], T=[(0,1,1,1),(.5,1,.5,0)], Y=[(0,1,.5,.5),(1,1,.5,.5),(.5,.5,.5,0)])
def neon(name, text, h, w, gap):
    m = M(); total = len(text)*w+(len(text)-1)*gap
    for i, ch in enumerate(text):
        for x0,y0,x1,y1 in L[ch]:
            p = np.array([-total/2+i*(w+gap)+x0*w, y0*h]); q = np.array([-total/2+i*(w+gap)+x1*w, y1*h]); d = q-p
            m.box((np.linalg.norm(d)+.1,.1,.1),'cream',((p[0]+q[0])/2,(p[1]+q[1])/2,0),(0,0,math.degrees(math.atan2(d[1],d[0]))))
    m.f = [([v*np.array([-1,1,1]) for v in pts][::-1], c) for pts, c in m.f]   # das Spiel spiegelt Modelle beim Import in X
    m.save(name)
neon('sp2_neon_slap', 'SLAP', 1.5, .95, .4); neon('sp2_neon_party', 'PARTY', .95, .62, .3)
m = M(); m.box((6.4,3.6,.2),'dark',(0,1.8,0)); m.box((6.6,.12,.3),'steel2',(0,3.6,0)); m.box((6.6,.12,.3),'steel2',(0,0,0))
for x in (-2.4,2.4): m.box((.18,5,.18),'steel2',(x,-2.5,.3))
m.save('sp2_tafel')

for n,(w,h,wall,rows) in enumerate(((7,28,'far1',12),(9,20,'far2',8),(6,36,'far3',15),(11,16,'far2',6))):   # Hochhäuser: Wand und Licht getrennt
    m = M(); g = M(); m.box((w,h,6),wall,(0,h/2,0)); m.box((w+.4,.5,6.4),'dark',(0,h+.1,0)); c = int(w//1.5)
    for i in range(rows):
        for j in range(c):
            p = ((j-(c-1)/2)*1.42,1.6+i*(h-2)/rows,-3.02)
            if r.random() < .38: g.box((.75,1.0,.1),'cream',p)
            else: m.box((.75,1.0,.1),'glass',p)
    if n%2 == 0: m.cone(.12,.05,4,'dark',(w*.2,h,0),seg=6)
    else: m.box((2,1.6,2),'dark',(-w*.2,h+.9,0))
    m.save(f'sp2_haus_{n+1}'); g.save(f'sp2_haus_{n+1}_licht')
m = M(); m.ell((1,1,1),'cream',seg=24,ring=16); m.save('sp2_mond')
