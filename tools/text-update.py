"""Bereitet ein Workshop-Update vor, bei dem sich NUR der Anleitungstext aendert. Laedt nichts hoch, das geht nur nach neuer Freigabe von Daniel.
Grundlage ist die abonnierte Workshop-Fassung, damit sonst nichts anders ist. Aufruf: python tools/text-update.py <texte.json: {"Moorhuhn_A": "Text", ...}>"""
import datetime, json, pathlib, shutil, sys
ID = dict(Slap_Party_2=3866525548, Hoops=3866519983, Scheibenkick=3866514944, Blob_Volley=3866509455, Farbflucht=3866503898, Vollschwung=3866498358, Pfeilhagel=3866493670, Dodgeball=3866488837, Waffenleiter=3866484162, Eulenblick=3866479270, Letzte_Kugel=3866474454, Yeti_Weitschlag=3864941890, Sideswipe=3864939452, Yeti_OrcaSlap=3862374482, Slap_City=3862201063, Moorhuhn_B=3862195634, Moorhuhn_A=3862193262)
steam = pathlib.Path('C:/Program Files (x86)/Steam/steamapps/workshop/content/880940'); w = pathlib.Path(__file__).resolve().parent.parent.parent
texte = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')); jetzt = datetime.datetime.now().astimezone(); ziel = w / f'upload-texte-{jetzt:%Y-%m-%d}'; assert not ziel.exists(), f'{ziel} gibt es schon'
privat = [x.encode() for x in (w / 'privat.txt').read_text(encoding='utf-8').split()]
def tausche(f, feld, neu):
    roh = f.read_bytes().decode('utf-8'); d = json.loads(roh.lstrip('\ufeff')); alt = d[feld]; treffer = [s for s in {json.dumps(alt, ensure_ascii=False), json.dumps(alt)} if s in roh]; assert treffer and roh.count(treffer[0]) == 1, f'{f}: {feld}'
    f.write_bytes(roh.replace(treffer[0], json.dumps(neu, ensure_ascii=False)).encode('utf-8')); e = json.loads(f.read_bytes().decode('utf-8-sig')); assert {**d, feld: neu} == e; return alt
for name, text in texte.items():
    o = ziel / f'MCP_{name}'; shutil.copytree(steam / str(ID[name]), o); alt = tausche(o / 'Data/MinigameDefinitionData.json', 'Description', text)
    tausche(o / 'Data/Meta.json', 'LastModified', jetzt.isoformat(timespec='microseconds').replace('+', '0+'))
    m = json.loads((o / 'Data/Meta.json').read_text(encoding='utf-8-sig')); s = json.loads((o / 'Data/WorkshopItem.json').read_text(encoding='utf-8-sig')); assert m['Name'] == f'MCP_{name}' and s['publishedFileId'] == ID[name], name
    for p in o.rglob('*'): assert not (p.is_file() and any(x in p.read_bytes() for x in privat)), f'{p}: enthaelt Persoenliches'
    print(f'{name}: {ID[name]}, {len(alt)} -> {len(text)} Zeichen')
