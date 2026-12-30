"""Entwicklung: nimmt beim Host jeden Anleitungsbildschirm auf. python anleitungen.py <Testordner> <hoechstens Minuten>"""
import sys, time, pathlib, re
o = pathlib.Path(sys.argv[1]); end = time.time() + float(sys.argv[2]) * 60; f = open(o/'host'/'player.log', encoding='utf-8', errors='replace'); f.seek(0, 2); done = set()
while time.time() < end:
    l = f.readline()
    if not l: time.sleep(.2); continue
    m = re.match(r'Loading Minigame: (MCP_\w+)', l)
    if m and m[1] not in done: done.add(m[1]); time.sleep(1.6); (o/'host'/'befehl.txt').write_text(f'bild anl_{m[1]}\n'); print('Anleitung', m[1], flush=True)
