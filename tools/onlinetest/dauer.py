"""Entwicklung: Dauer der Spielabschnitte aus der Mitschrift des Hosts. python dauer.py <Testordner>"""
import sys
rows=[]; prev=None; last=0
for z in open(sys.argv[1]+'/host/spur.txt',encoding='utf-8'):
    t=z.strip().split('|'); k=(t[1],t[2]) if len(t)>2 else ('-',''); last=int(t[0])
    if k!=prev: rows.append([k,last]); prev=k
rows.append([('-',''),last]); out={}; cur=None
for i,(k,ms) in enumerate(rows[:-1]):
    d=(rows[i+1][1]-ms)/1000
    if k[0]=='-': cur=None; continue
    if cur is None: cur=(k[0],ms); out[cur]=[]
    out[cur].append((k[1],d,ms))
for (n,ms),v in out.items():
    s=[x for x in v if x[0]=='Countdown']; e=v[-1]; total=(e[2]+e[1]*1000-s[0][2])/1000 if s else 0
    print(f"{n} | vom ersten Countdown bis zum Siegerbild {total:.0f} s |", ', '.join(f'{a} {d:.1f}' for a,d,_ in v if a not in ('None','WaitingForLoad')))
