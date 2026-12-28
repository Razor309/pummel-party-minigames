"""Erzeugt alle eigenen Modelle (OBJ), die Farbpalette (PNG) und Geräusche (WAV) fürs Mod-Pack. Alles selbst gemacht, keine Fremddaten.
Front der Modelle = +Z, Ursprung = Mitte unten."""
import math, os, wave
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'); os.makedirs(OUT, exist_ok=True)
PAL = dict(white=(245,245,240), cream=(250,225,170), brown=(150,90,45), dbrown=(95,55,30), red=(220,45,40), orange=(250,150,30), yellow=(255,215,60), gold=(255,185,20),
           black=(28,30,36), navy=(38,48,72), pink=(248,160,175), dpink=(225,110,135), blue=(70,150,225), lblue=(170,215,245), ice=(205,235,250), grey=(140,145,155),
           dgrey=(80,85,95), green=(90,170,70), dgreen=(50,115,55), wood=(170,115,65), purple=(140,90,190), skin=(245,195,150), teal=(50,180,170), silver=(200,205,215), beige=(225,200,160))
NAMES = list(PAL); N = 8
def palette():
    im = Image.new('RGB', (N*16, N*16), (255,0,255))
    for i, n in enumerate(NAMES): im.paste(PAL[n], ((i%N)*16, (i//N)*16, (i%N)*16+16, (i//N)*16+16))
    im.save(f'{OUT}/palette.png')
def uv(c): i = NAMES.index(c); return ((i%N)+.5)/N, 1-((i//N)+.5)/N
def rot(ax=0, ay=0, az=0):
    ax, ay, az = map(math.radians, (ax, ay, az)); c, s = math.cos, math.sin
    return np.array([[c(ay),0,s(ay)],[0,1,0],[-s(ay),0,c(ay)]]) @ np.array([[1,0,0],[0,c(ax),-s(ax)],[0,s(ax),c(ax)]]) @ np.array([[c(az),-s(az),0],[s(az),c(az),0],[0,0,1]])
class M:
    def __init__(s): s.f = []
    def add(s, vs, faces, c, p=(0,0,0), r=(0,0,0)):
        vs = np.asarray(vs, float) @ rot(*r).T + np.array(p)
        mid = vs.mean(0)
        for f in faces:  # Flächen immer nach außen drehen
            pts = [vs[i] for i in f]; a = sum(np.cross(pts[i], pts[(i+1)%len(pts)]) for i in range(len(pts)))
            s.f.append((pts if a @ (np.mean(pts, 0)-mid) >= 0 else pts[::-1], c))
        return s
    def box(s, size, c, p=(0,0,0), r=(0,0,0), taper=1.0):
        x, y, z = [v/2 for v in size]; t = taper
        v = [(-x,-y,-z),(x,-y,-z),(x,-y,z),(-x,-y,z),(-x*t,y,-z*t),(x*t,y,-z*t),(x*t,y,z*t),(-x*t,y,z*t)]
        return s.add(v, [(0,1,2,3),(7,6,5,4),(4,5,1,0),(5,6,2,1),(6,7,3,2),(7,4,0,3)], c, p, r)
    def ell(s, rad, c, p=(0,0,0), r=(0,0,0), seg=10, ring=7):
        v = [(0,rad[1],0)]
        for i in range(1, ring):
            a = math.pi*i/ring
            for j in range(seg): b = 2*math.pi*j/seg; v.append((rad[0]*math.sin(a)*math.cos(b), rad[1]*math.cos(a), rad[2]*math.sin(a)*math.sin(b)))
        v.append((0,-rad[1],0)); f = []; L = len(v)-1
        for j in range(seg):
            k = (j+1)%seg; f.append((0,1+k,1+j)); o = 1+(ring-2)*seg; f.append((L,o+j,o+k))
            for i in range(ring-2): q = 1+i*seg; f.append((q+j,q+k,q+seg+k,q+seg+j))
        return s.add(v, f, c, p, r)
    def cone(s, r0, r1, h, c, p=(0,0,0), r=(0,0,0), seg=10):  # Achse Y, r0 unten, r1 oben
        v = [(r0*math.cos(2*math.pi*j/seg),0,r0*math.sin(2*math.pi*j/seg)) for j in range(seg)] + [(r1*math.cos(2*math.pi*j/seg),h,r1*math.sin(2*math.pi*j/seg)) for j in range(seg)]
        f = [tuple(range(seg)), tuple(reversed(range(seg,2*seg)))] + [(j,seg+j,seg+(j+1)%seg,(j+1)%seg) for j in range(seg)]
        return s.add(v, f, c, p, r)
    def save(s, name):
        # Normale je Fläche nach außen, flache Schattierung; jede Fläche eigene Ecken
        lines = [f'o {name}']; vt, vn, ff = [], [], []; vi = 0
        for pts, c in s.f:
            a = np.zeros(3)
            for i in range(len(pts)): a += np.cross(pts[i], pts[(i+1)%len(pts)])
            ln = np.linalg.norm(a)
            if ln < 1e-12: continue
            for q in pts: lines.append('v %.4f %.4f %.4f' % tuple(q))
            vt.append('vt %.4f %.4f' % uv(c)); vn.append('vn %.4f %.4f %.4f' % tuple(a/ln)); k = len(vt)
            for t in range(1, len(pts)-1): ff.append('f ' + ' '.join(f'{vi+i+1}/{k}/{k}' for i in (0,t,t+1)))
            vi += len(pts)
        open(f'{OUT}/{name}.obj', 'w', newline='\n').write('\n'.join(lines+vt+vn+ff)+'\n')
        P = np.array([q for pts,_ in s.f for q in pts]); print(name, 'Größe', np.round(P.max(0)-P.min(0),2), 'min', np.round(P.min(0),2), 'Dreiecke', len(ff))
def eyes(m, x, y, z, r=.05, white=True):
    for sx in (-1,1):
        if white: m.ell((r*1.5,r*1.7,r), 'white', (sx*x,y,z), seg=8, ring=6)
        m.ell((r*.8,r,r*.7), 'black', (sx*x,y,z+r*.75), seg=8, ring=6)
def hen(name, body, wing, tail):
    m = M(); m.ell((.36,.34,.42), body, (0,.46,-.04)); m.ell((.22,.27,.22), body, (0,.82,.2)); m.ell((.26,.2,.2), body, (0,.62,.16))
    for sx in (-1,1):
        m.ell((.08,.2,.27), wing, (sx*.35,.5,-.06), (-15,0,sx*8)); m.box((.05,.18,.05), 'orange', (sx*.13,.09,0)); m.box((.16,.04,.22), 'orange', (sx*.13,.02,.05))
    for i,a in enumerate((-22,0,22)): m.ell((.07,.24,.09), tail, (math.sin(math.radians(a))*.14,.78,-.42), (-32,0,-a))
    m.cone(.08,.0,.2,'orange',(0,.82,.38),(90,0,0),6)
    for i,(z,h) in enumerate(((.28,.1),(.18,.13),(.08,.1))): m.ell((.045,h,.07), 'red', (0,1.08,z))
    m.ell((.05,.09,.05),'red',(0,.68,.4)); eyes(m,.12,.9,.35,.045); m.save(name)
def chick():
    m = M(); m.ell((.4,.38,.4),'gold',(0,.42,0)); m.ell((.3,.29,.3),'yellow',(0,.86,.06)); m.cone(.09,0,.2,'orange',(0,.84,.32),(90,0,0),6)
    for sx in (-1,1): m.ell((.08,.17,.2),'yellow',(sx*.38,.46,0),(0,0,sx*25)); m.box((.2,.05,.26),'orange',(sx*.17,.025,.05))
    for a in (-20,0,20): m.cone(.03,.0,.2,'orange',(math.sin(math.radians(a))*.04,1.12,.04),(0,0,-a),5)
    eyes(m,.13,.93,.31,.055); m.save('kueken')
def pig():
    m = M(); m.ell((.36,.36,.44),'pink',(0,.46,-.04)); m.ell((.3,.28,.26),'pink',(0,.76,.26)); m.cone(.13,.12,.12,'dpink',(0,.72,.46),(90,0,0))
    for sx in (-1,1):
        m.ell((.03,.045,.02),'dbrown',(sx*.05,.72,.585),seg=6,ring=5); m.cone(.1,0,.2,'dpink',(sx*.19,.96,.22),(15,0,-sx*22),4)
        for z in (-.22,.16): m.cone(.09,.1,.2,'dpink',(sx*.2,0,z),seg=8)
    m.ell((.05,.05,.09),'dpink',(0,.55,-.5)); eyes(m,.12,.86,.46,.045)
    # Schild mit Herz: „nicht schießen“
    m.box((.05,.55,.05),'wood',(0,1.2,-.12)); m.box((.5,.42,.05),'white',(0,1.55,-.12)); m.ell((.09,.09,.03),'red',(-.07,1.6,-.08)); m.ell((.09,.09,.03),'red',(.07,1.6,-.08)); m.box((.17,.17,.05),'red',(0,1.53,-.08),(0,0,45)); m.save('ferkel')
def penguin():
    m = M(); m.ell((.38,.56,.34),'navy',(0,.62,0)); m.ell((.29,.45,.12),'white',(0,.56,.25)); m.ell((.29,.28,.28),'navy',(0,1.24,.02)); m.ell((.2,.17,.1),'white',(0,1.2,.22))
    m.cone(.09,0,.24,'orange',(0,1.19,.28),(90,0,0),6)
    for sx in (-1,1): m.ell((.06,.36,.15),'navy',(sx*.4,.72,0),(0,0,sx*22)); m.ell((.15,.05,.2),'orange',(sx*.17,.05,.1))
    eyes(m,.1,1.3,.27,.045); m.cone(.31,.31,.09,'red',(0,1.0,0),seg=12); m.box((.12,.34,.06),'red',(.18,.84,.31),(10,0,8)); m.save('pinguin')
def penguin_fly():  # liegend im Flug, Bauch nach unten, Schnabel voraus; Mitte auf Kapselhöhe
    m = M(); m.ell((.36,.32,.58),'navy',(0,.6,-.05)); m.ell((.28,.14,.48),'white',(0,.4,-.02)); m.ell((.28,.27,.28),'navy',(0,.78,.6)); m.ell((.19,.13,.14),'white',(0,.72,.76)); m.cone(.09,0,.26,'orange',(0,.76,.85),(90,0,0),6)
    for sx in (-1,1): m.ell((.4,.05,.16),'navy',(sx*.58,.64,-.1),(0,sx*28,sx*8)); m.ell((.09,.05,.2),'orange',(sx*.15,.55,-.68))
    eyes(m,.12,.9,.8,.045); m.cone(.3,.3,.09,'red',(0,.7,.36),(75,0,0),12); m.box((.1,.05,.5),'red',(.16,.94,.1),(12,0,0)); m.save('pinguin_flug')
def yeti():
    m = M(); m.ell((1.0,1.15,.8),'white',(0,1.7,0)); m.ell((.72,.75,.3),'lblue',(0,1.55,.6)); m.ell((.66,.62,.58),'white',(0,3.05,.12)); m.ell((.46,.42,.2),'lblue',(0,3.0,.58))
    m.box((.5,.1,.1),'black',(0,2.76,.76)); 
    for sx in (-1,1):
        m.cone(.05,0,.16,'white',(sx*.15,2.74,.8),seg=5); m.cone(.3,.42,.9,'white',(sx*.5,0,0)); m.ell((.4,.18,.5),'lblue',(sx*.5,.16,.18)); m.cone(.14,.0,.55,'grey',(sx*.45,3.45,.1),(0,0,-sx*28),7)
    m.ell((.34,.95,.36),'white',(-1.12,1.7,.1),(-10,0,-18)); m.ell((.27,.27,.27),'lblue',(-1.42,.85,.2))
    m.ell((.34,.8,.36),'white',(1.2,2.3,.35),(-60,0,14)); m.ell((.28,.28,.28),'lblue',(1.35,2.65,1.05))
    eyes(m,.2,3.14,.74,.1); m.box((.62,.1,.12),'grey',(0,3.36,.68)); m.save('yeti')
def club():
    m = M(); m.cone(.12,.16,1.2,'wood',(0,0,0)); m.cone(.16,.4,1.5,'brown',(0,1.2,0)); m.ell((.4,.2,.4),'brown',(0,2.7,0))
    for i in range(8): a = i*math.pi/4; m.cone(.07,0,.2,'silver',(math.cos(a)*.3,1.9+(i%2)*.5,math.sin(a)*.3),(90,90-math.degrees(a),0),5)
    m.save('keule')
def orca():
    m = M(); m.ell((1.1,1.05,3.0),'black',(0,1.2,0),seg=14,ring=10); m.ell((.85,.7,2.3),'white',(0,.72,.35),seg=12,ring=8); m.ell((.12,.9,.5),'black',(0,2.6,-.2),(-25,0,0))
    for sx in (-1,1): m.ell((.95,.1,.4),'black',(sx*1.3,.75,.9),(0,sx*25,-sx*20)); m.ell((.9,.09,.42),'black',(sx*.7,1.35,-3.1),(0,-sx*30,0)); m.ell((.14,.22,.42),'white',(sx*.9,1.62,1.55),(0,0,sx*20)); m.ell((.08,.09,.09),'white',(sx*.86,1.4,2.05)); 
    m.save('orca')
def ring(name, r0, r1, c, th=.2, seg=40):
    v=[]; 
    for z in (-th/2,th/2):
        for r in (r0,r1):
            for j in range(seg): a=2*math.pi*j/seg; v.append((r*math.cos(a),r*math.sin(a),z))
    f=[]
    for j in range(seg):
        k=(j+1)%seg; a,b,cc,d=0,seg,2*seg,3*seg
        f+= [(a+j,b+j,b+k,a+k),(cc+j,cc+k,d+k,d+j),(b+j,d+j,d+k,b+k)]
        if r0>0: f.append((a+j,a+k,cc+k,cc+j))
    m=M(); m.add(v,f,c); return m
def aim(): m=ring('',1.15,1.34,'orange',.1,48); m.save('zielkreis')  # Yeti-Weitschlag: hier muss der Pinguin beim Schlag sein
def discs():
    m=M()
    for r0,r1,c,z in ((2.0,4.0,'white',0),(1.6,2.0,'red',.02),(.5,1.6,'white',.04),(0,.5,'red',.06),(3.6,4.05,'red',.03)):
        for pts,col in ring('',r0,r1,c).f: m.f.append(([q+np.array([0,0,z]) for q in pts],col))
    m.save('zielscheibe')
def glove():
    m=M(); m.ell((.42,.48,.4),'red',(0,.5,.1)); m.ell((.17,.26,.18),'red',(.38,.45,.12),(0,0,-20)); m.cone(.3,.33,.28,'white',(0,-.1,0)); m.save('handschuh')
def winter():
    m=M(); r=np.random.default_rng(5)
    for x,y,z,s in ((0,0,0,1.5),(-1.6,-.2,.1,1.1),(1.7,-.15,-.1,1.2),(.6,.5,.2,1.0),(-3,-.4,0,.7),(3.1,-.4,0,.75)): m.ell((s*1.2,s*.75,s),'white',(x,y,z),seg=12,ring=8)
    m.save('wolke')
    m=M(); m.box((14,14,30),'lblue',(8.2,-7,0)); m.box((14.4,.7,30.6),'white',(8.2,.0,0))   # Klippe: Oberkante y=0, Kante bei x=-1.2
    for i in range(16):
        z=-14+i*1.87; h=float(r.uniform(1.2,4)); m.cone(.35,0,h,'white',(1.05,-.35,z),(180,0,0),6)
    for i in range(26): m.box((.25,float(r.uniform(.8,3)),float(r.uniform(.6,2.4))),('white','cyan' if 'cyan' in PAL else 'silver')[int(r.integers(0,2))],(1.15,float(r.uniform(-13,-3)),float(r.uniform(-14,14))))
    m.save('klippe')
    m=M(); m.box((2.3,.22,2.6),'wood',(0,-.11,0))
    for x in (-.9,0,.9): m.box((.14,.06,2.6),'dbrown',(x,.02,0))
    m.box((2.3,.12,.18),'red',(0,.02,-1.25)); m.save('falltuer')
    m=M()
    for h,c,d in ((4,'white',.5),(2.4,'blue',.62),(1.0,'red',.74)): m.box((d,h*2,25),c,(0,0,0))
    for y in (-4.1,4.1): m.box((.9,.3,25.4),'wood',(0,y,0))
    for z in (-12.6,12.6): m.box((.9,8.5,.3),'wood',(0,0,z))
    m.save('zielwand')
def city():
    r=np.random.default_rng(11)
    for n,(w,h,wall,rows) in enumerate(((7,26,'navy',11),(9,18,'purple',7),(6,34,'dgrey',14),(11,14,'teal',5))):
        m=M(); m.box((w,h,6),wall,(0,h/2,0)); m.box((w+.5,.5,6.5),'black',(0,h+.1,0)); c=int(w//1.7)
        for i in range(rows):
            for j in range(c): m.box((.8,1.1,.12),('yellow','yellow','orange','black','navy')[int(r.integers(0,5))],((j-(c-1)/2)*1.6,1.6+i*(h-2)/rows,-3.02))
        if n%2==0: m.cone(.12,.05,4,'dgrey',(w*.2,h,0),seg=6); m.ell((.25,.25,.25),'red',(w*.2,h+4,0))
        m.save(f'hochhaus_{n+1}')
def roof():
    m=M(); m.box((16,.35,1.9),'dgrey',(0,-.175,0)); m.box((16.3,.3,.25),'silver',(0,-.12,-.98)); m.box((15.6,6,1.7),'red',(0,-3.3,0))
    r=np.random.default_rng(2)
    for y in range(11):
        for x in range(13): 
            if r.random()<.5: m.box((1.0,.36,.06),('brown','dpink','orange')[int(r.integers(0,3))],(-7.2+x*1.2+(y%2)*.6-.3,-.8-y*.5,-.86))
    for x in (-5,0,5): m.box((1.5,1.9,.1),'silver',(x,-3.4,-.88)); m.box((1.25,1.65,.12),'yellow',(x,-3.4,-.9)); m.box((.08,1.65,.14),'silver',(x,-3.4,-.91))
    m.save('dach')
    for n,(w,a,b) in enumerate(((3.6,'red','white'),(4.2,'blue','white'))):
        m=M(); m.box((w,.2,1.7),'wood',(0,-.1,0)); k=int(w/.3)
        for i in range(k): m.box((w/k,.36,.1),(a,b)[i%2],(-w/2+(i+.5)*w/k,-.3,-.86))
        m.box((w,.12,.12),'silver',(0,-.52,-.86)); m.save(f'markise_{n+1}')
def hats():
    for i,(c,d) in enumerate((('teal','white'),('gold','red'),('red','black'))):
        m=M(); m.cone(.24,.0,.55,c,(0,0,0),seg=12); m.ell((.08,.08,.08),d,(0,.56,0)); 
        for k in range(3): m.cone(.235-.075*k,.215-.075*k,.05,d,(0,.05+.16*k,0),seg=12)
        if i==2:
            for k in range(6): a=k*math.pi/3; m.cone(.04,0,.16,'gold',(math.cos(a)*.22,.03,math.sin(a)*.22),(60,90-math.degrees(a),0),5)
        m.save(f'huetchen_{i+1}')
def pack():
    m=M()
    for sx in (-1,1): m.cone(.1,.1,.42,'red',(sx*.12,-.2,0)); m.cone(.1,0,.16,'white',(sx*.12,.22,0)); m.cone(.05,.1,.1,'dgrey',(sx*.12,-.3,0))
    m.box((.3,.12,.08),'dgrey'); m.save('rucksack')
def planks():
    # Bretterwand 24 lang (Z), 4,5 hoch, Mitte unten
    m=M(); r=np.random.default_rng(3)
    for i in range(48): m.box((.16,4.3+r.uniform(-.15,.2),.47),('wood','brown','wood','beige')[int(r.integers(0,3))],(0,2.15,-11.75+i*.5))
    for y in (.7,3.4): m.box((.26,.22,24),'dbrown',(0,y,0))
    m.save('bretterwand')
def counter():
    m=M()
    for i in range(8): m.box((.52,.95,.14),('wood','brown')[i%2],(-1.86+i*.53,.47,0))
    m.box((4.5,.12,.6),'beige',(0,1.0,0)); m.box((4.4,.1,.18),'dbrown',(0,.25,-.02)); m.save('theke')
def terrace():
    # 50 breit, 1 tief gedacht: Erdkante mit Grasnarbe, Oberkante y=0, geht nach hinten (+Z)
    m=M(); r=np.random.default_rng(5); m.box((56,4,4),'brown',(0,-2.05,2)); m.box((56,.3,4.2),'green',(0,-.15,2)); 
    for i in range(70): m.cone(.16,0,r.uniform(.2,.5),('green','dgreen')[i%2],(r.uniform(-27,27),-.02,r.uniform(.05,.5)),(r.uniform(-12,12),0,r.uniform(-12,12)),5)
    m.save('terrasse')
# ---------------- Geräusche ----------------
SR=32000; rng=np.random.default_rng(7)
def wav(name,x):
    x=np.asarray(x,float); x=x/max(1e-9,np.abs(x).max())*.85; n=min(len(x),200); x[-n:]*=np.linspace(1,0,n)
    with wave.open(f'{OUT}/{name}.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes())
def T(d): return np.arange(int(SR*d))/SR
def lp(x,a): 
    y=np.empty_like(x); s=0.
    for i,v in enumerate(x): s+=a*(v-s); y[i]=s
    return y
def sweep(f): return np.sin(2*np.pi*np.cumsum(f)/SR)
def sounds():
    def cluck(f0,d): t=T(d); f=f0*(1+.5*np.sin(np.pi*t/d)); return (sweep(f)+.5*sweep(2*f)+.25*sweep(3*f)+.15*rng.normal(size=len(t)))*np.sin(np.pi*t/d)**.6
    g=lambda d: np.zeros(int(SR*d))
    wav('gackern', np.concatenate([cluck(620,.07),g(.03),cluck(700,.07),g(.03),cluck(980,.26)])); wav('piep', np.concatenate([cluck(2300,.06),g(.02),cluck(2800,.09)]))
    t=T(.55); wav('quiek', sweep(700+900*np.sin(np.pi*t/.55))*(1+.6*np.sin(2*np.pi*38*t))*np.sin(np.pi*t/.55)**.5)
    t=T(.28); n=rng.normal(size=len(t)); wav('klatsch', (n-lp(n,.12))*np.exp(-t*38)+.7*np.sin(2*np.pi*170*t)*np.exp(-t*30)+.5*(n)*np.exp(-np.abs(t-.012)*220))
    t=T(.5); n=rng.normal(size=len(t)); wav('wumms', lp(n,.2)*np.exp(-t*14)*2+np.sin(2*np.pi*(95*t-60*t*t))*np.exp(-t*8)+(n-lp(n,.2))*np.exp(-t*60))
    t=T(.35); n=rng.normal(size=len(t)); wav('wusch', (lp(n,.35)-lp(n,.06))*np.sin(np.pi*t/.35)**2)
    t=T(.9); n=rng.normal(size=len(t)); wav('platsch', (lp(n,.5)-lp(n,.03))*(np.exp(-t*7)+.5*np.exp(-np.abs(t-.22)*12)))
    t=T(.45); wav('boing', sweep(190+260*np.exp(-t*6)*(1+.5*np.sin(2*np.pi*22*t)))*np.exp(-t*7))
    t=T(.16); wav('plopp', sweep(300+1500*(t/.16)**2)*np.exp(-t*12))
    t=T(.9); n=rng.normal(size=len(t)); wav('schlag_keule', 1.6*lp(n,.3)*np.exp(-t*24)+1.3*np.sin(2*np.pi*(130*t-50*t*t))*np.exp(-t*11)+.3*sweep(900*np.exp(-t*2)+200)*np.exp(-t*6)*(t>.05))
    t=T(1.2); wav('fanfare', sum(((t>=s)&(t<e))*(np.sign(np.sin(2*np.pi*f*t))*.4+np.sin(2*np.pi*f*t))*np.exp(-(t-s)*3) for s,e,f in ((0,.15,523),(.15,.3,659),(.3,.45,784),(.45,1.2,1046))))
palette(); hen('huhn_braun','brown','dbrown','dbrown'); hen('huhn_weiss','white','silver','grey'); chick(); pig(); penguin(); penguin_fly(); yeti(); club(); orca(); aim(); discs(); glove(); planks(); counter(); terrace(); hats(); pack(); city(); roof(); winter(); sounds()
