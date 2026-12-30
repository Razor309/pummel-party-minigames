"""Packt den Installationsassistenten mit dem neuesten Plugin-Paket.
Aufruf: python paket.py. Ergebnis: ../../weitergabe/Pummel-Party-Minigames-Installer-<Datum des Plugin-Pakets>.zip"""
import pathlib, re, zipfile
here = pathlib.Path(__file__).resolve().parent
out = here.parent.parent / 'weitergabe'
plugins = max(p for p in out.glob('Minigame-Plugins-*.zip') if re.fullmatch(r'Minigame-Plugins-\d{4}-\d\d-\d\d\.zip', p.name))


def crlf(name):
    return (here / name).read_text(encoding='utf-8-sig').replace('\r\n', '\n').replace('\n', '\r\n')


files = {
    'Installieren.cmd': crlf('Installieren.cmd').encode('ascii'),
    'Deinstallieren.cmd': crlf('Deinstallieren.cmd').encode('ascii'),
    'Dateien/Deinstaller.ps1': crlf('Deinstaller.ps1').encode('utf-8-sig'),
    'Dateien/Installer.ps1': crlf('Installer.ps1').encode('utf-8-sig'),  # Windows PowerShell liest Umlaute nur mit BOM richtig
    f'Dateien/{plugins.name}': plugins.read_bytes()}
for n, d in files.items():
    assert not any(w.encode() in d for w in (here.parent.parent / 'privat.txt').read_text(encoding='utf-8').split()), n  # privat.txt: Wörter, die nie mitgehen dürfen, liegt ausserhalb des Repos
z = out / plugins.name.replace('Minigame-Plugins', 'Pummel-Party-Minigames-Installer')
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as f:
    for n, d in files.items():
        f.writestr(n, d)
with zipfile.ZipFile(z) as f:
    assert f.testzip() is None
    print(z.name, z.stat().st_size // 1024, 'KB', f.namelist())
