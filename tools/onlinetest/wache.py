"""Entwicklung: begleitet den Online-Test. python wache.py <Testordner> <Zahl der Minigames> <hoechstens Minuten>. Macht je Minigame zeitgleiche Bilder und meldet das Ende."""
import sys, time, pathlib
o = pathlib.Path(sys.argv[1]); want = int(sys.argv[2]); end = time.time() + float(sys.argv[3]) * 60; seen = []; cur = ''; t0 = 0; shots = []; quiet = 0
def last(r):
    p = o / r / 'spur.txt'
    with open(p, 'rb') as f: f.seek(0, 2); f.seek(max(0, f.tell() - 3000)); l = f.read().decode('utf-8', 'replace').strip().split('\n')[-1].split('|')
    return l
def shot(n):
    for r in ('host', 'gast'): (o / r / 'befehl.txt').write_text(f'bild {n}\n')
while time.time() < end:
    time.sleep(.5)
    try: l = last('host')
    except Exception: continue
    name = l[1] if len(l) > 2 and l[2] not in ('Loading',) else ''
    if len(l) > 2 and l[2] == 'Playing' and name != cur: cur = name; t0 = time.time(); shots = [6, 16, 32]; seen.append(name); print(time.strftime('%H:%M:%S'), 'laeuft', name, flush=True)
    if cur and shots and time.time() - t0 > shots[0]: shot(f'{len(seen):02d}_{cur}_{shots.pop(0)}')
    if len(l) <= 2 or l[1] == '-':
        if cur: time.sleep(1.5); shot(f'{len(seen):02d}_{cur}_ende'); print(time.strftime('%H:%M:%S'), 'fertig', cur, round(time.time() - t0), 's', flush=True); cur = ''
        if len(seen) >= want: print('alle durch'); break
