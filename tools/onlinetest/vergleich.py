"""Entwicklung: vergleicht die Mitschriften von Host und Gast. python vergleich.py <Testordner> [von_ms bis_ms]
Je Minigame: Abstand derselben Figur auf beiden Seiten (zur gleichen Uhrzeit und mit bestem Zeitversatz), Punkte, Leben, laengstes Bild."""
import sys, collections, bisect, statistics as st
o = sys.argv[1]
def lies(r):
    g = collections.OrderedDict(); n = 0; prev = ''
    for z in open(f'{o}/{r}/spur.txt', encoding='utf-8'):
        t = z.rstrip('\n').split('|')
        if len(t) < 5: prev = ''; continue
        if t[1] != prev: prev = t[1]; n += 1
        k = t[1]; e = g.setdefault(k, []); p = {}
        for s in t[5:]:
            a = s.split(',')
            if len(a) >= 7: p[a[0]] = (a[1], a[2], a[3], float(a[4]), float(a[5]), float(a[6]))
        e.append((int(t[0]), t[2], float(t[3]), float(t[4]), p))
    return g
H, G = lies('host'), lies('gast')
print(f"{'Minigame':20}{'s':>5}{'Mittel':>8}{'95 %':>7}{'Max':>7}{'Versatz':>9}{'danach':>8}{'95 %':>7}  Punkte am Ende gleich | Leben ungleich | laengstes Bild Host/Gast ms")
for k in H:
    h = [e for e in H[k] if e[1] == 'Playing']; g = [e for e in G.get(k, []) if e[1] == 'Playing']
    if not h or not g: print(f'{k:20} nur auf einer Seite: Host {len(h)} Gast {len(g)}'); continue
    ht = [e[0] for e in h]
    def dist(off):
        d = []
        for e in g:
            i = bisect.bisect(ht, e[0] - off)
            if 0 < i < len(ht) and ht[i] - ht[i-1] < 300:
                a, b = h[i-1], h[i]; w = (e[0] - off - a[0]) / (b[0] - a[0])
                for s, q in e[4].items():
                    if s in a[4] and s in b[4]:
                        u, v = a[4][s], b[4][s]
                        if sum((u[j]-v[j])**2 for j in (3,4,5)) ** .5 > 4: continue  # Umsetzen zwischen zwei Messungen
                        d.append(sum((u[j] + w * (v[j]-u[j]) - q[j]) ** 2 for j in (3,4,5)) ** .5)
        return d or [0]
    d = sorted(dist(0)); best = min(range(-300, 420, 30), key=lambda x: st.median(dist(x))); b = sorted(dist(best)); q = lambda l, p: l[min(len(l)-1, int(p*len(l)))]
    pa = {s: v[2] for s, v in H[k][-1][4].items()}; pb = {s: v[2] for s, v in G[k][-1][4].items()}
    alive = 0
    for e in g:
        i = bisect.bisect(ht, e[0]); 
        if 2 < i < len(ht)-3: alive += sum(1 for s, v in e[4].items() if all(s in h[j][4] and h[j][4][s][1] != v[1] for j in range(i-3, i+3)))
    print(f"{k:20}{(ht[-1]-ht[0])/1000:5.0f}{st.mean(d):8.2f}{q(d,.95):7.2f}{d[-1]:7.1f}{best:7} ms{st.mean(b):8.2f}{q(b,.95):7.2f}  {'ja' if pa == pb else 'NEIN'} {pa} {pb if pa != pb else ''} | {alive} | {max(e[3] for e in h):.0f}/{max(e[3] for e in g):.0f}")
