"""Legt eingefrorene Kopien der Mods bereit, die in den Workshop sollen. Lädt NICHTS hoch, das geht nur nach neuer Freigabe von Daniel.
Aufruf: python tools/upload-bereit.py. Ergebnis: ../upload-bereit-<Datum>/MCP_*/ mit Titel, Beschreibung, Bild und Sichtbarkeit "Nicht gelistet"."""
import datetime, json, os, pathlib, re, shutil
code = pathlib.Path(__file__).resolve().parent.parent
mods = pathlib.Path(os.environ['USERPROFILE']) / 'AppData/LocalLow/Rebuilt Games/Pummel Party/WorkshopMods'
def ver(p): return re.search(r'<Version>(.*?)<', next((code / f'plugins/{p}-plugin/src/Plugin').glob('*.csproj')).read_text(encoding='utf-8'))[1]
def braucht(name, p): return f' Jeder Mitspieler braucht zusätzlich das Plugin-Paket ({name} {ver(p)}).'
NEU = {
    'MCP_Letzte_Kugel': ('Letzte Kugel', 'Ein Schuss, ein Treffer. Jeder Kill bringt eine neue Kugel, daneben bleibt nur die Faust.'),
    'MCP_Eulenblick': ('Eulenblick: Rotes Licht, grünes Licht', 'Lauf bei Grün, steh still bei Rot. Wer sich bewegt, während die Eule schaut, muss zurück zum Start.'),
    'MCP_Waffenleiter': ('Waffenleiter', 'Abschüsse bringen die nächste Waffe. Wer mit dem goldenen Messer trifft, gewinnt.' + braucht('Waffenleiter', 'gungame')),
    'MCP_Dodgeball': ('Dodgeball', 'Schlag die Rakete zurück, sie wird jedes Mal schneller. Der Letzte gewinnt.' + braucht('Dodgeball', 'dodgeball')),
    'MCP_Pfeilhagel': ('Pfeilhagel', 'Bogenduell in kleinen Arenen. Drei Pfeile, die du wieder einsammeln musst.' + braucht('Pfeilhagel', 'pfeilhagel')),
    'MCP_Vollschwung': ('Vollschwung', 'Schlag den Ball, bis er jemanden trifft. Jeder Treffer macht ihn schneller. Enthält helle Blitze.' + braucht('Vollschwung', 'vollschwung')),
    'MCP_Farbflucht': ('Farbflucht', 'Renn zur Trophäe. Hat der Hintergrund die Farbe deines Balkens, ist er weg.' + braucht('Farbflucht', 'farbflucht')),
    'MCP_Blob_Volley': ('Blob-Volleyball', 'Volleyball mit Blobs, zwei Teams, bis 7 Punkte.' + braucht('Blob-Volleyball', 'blobvolley')),
    'MCP_Scheibenkick': ('Scheibenkick', 'Fußball mit Scheiben, Rot gegen Blau.' + braucht('Scheibenkick', 'haxball')),
    'MCP_Hoops': ('Autokorb', 'Basketball mit Autos, Blau gegen Orange.' + braucht('Autoball', 'sideswipe')),
    'MCP_Slap_Party_2': ('Slap Party 2', 'Prügle alle vom Dach. Je mehr Prozent, desto weiter fliegst du.' + braucht('Slap Party', 'slapparty')),
}
UPDATE = {'MCP_Sideswipe': ('Autoball', 'Fußball mit Autos, Blau gegen Orange.' + braucht('Autoball', 'sideswipe'), 3864939452)}
ziel = code.parent / f'upload-bereit-{datetime.date.today().isoformat()}'
assert not ziel.exists(), f'{ziel} gibt es schon'
ziel.mkdir(); liste = []
for name, (titel, text, nummer) in {**{k: (*v, None) for k, v in NEU.items()}, **UPDATE}.items():
    ord_ = ziel / name; shutil.copytree(mods / name, ord_)
    bild = json.loads((ord_ / 'Data/MinigameDefinitionData.json').read_text(encoding='utf-8-sig'))['ScreenshotTextureGuid']; assert bild, f'{name}: kein Bild'
    meta = next(p for p in (ord_ / 'Assets').rglob('*.pmeta') if bild in p.read_text(errors='ignore')); png = meta.with_suffix(''); assert png.stat().st_size < 1_000_000, f'{png.name}: Steam nimmt nur Bilder unter 1 MB ({png.stat().st_size})'
    f = ord_ / 'Data/WorkshopItem.json'; d = json.loads(f.read_text(encoding='utf-8-sig'))
    d.update(title=titel, description=text, language='English', visibility=3, previewImageGuid={'serializedGuid': bild})
    if nummer: d['publishedFileId'] = nummer
    f.write_text(json.dumps(d, indent=4, ensure_ascii=False), encoding='utf-8')
    for p in ord_.rglob('*'):  # nichts Persönliches mitgeben
        if p.is_file(): b = p.read_bytes(); assert not any(w.encode() in b for w in (code.parent / 'privat.txt').read_text(encoding='utf-8').split()), f'{p}: enthält Persönliches'
    kb = sum(p.stat().st_size for p in ord_.rglob('*') if p.is_file()) // 1024
    liste.append({'mod': name, 'titel': titel, 'beschreibung': text, 'nummer': nummer, 'bild': str(png.relative_to(ziel)), 'kb': kb}); print(f"{name}: {titel} | {text} | {'Update ' + str(nummer) if nummer else 'neu'} | {kb} KB | {png.name} {png.stat().st_size // 1024} KB")
(ziel / 'liste.json').write_text(json.dumps(liste, indent=1, ensure_ascii=False), encoding='utf-8')
