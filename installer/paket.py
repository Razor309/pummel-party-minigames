"""Packt den Installationsassistenten. Die Plugins sind nicht dabei, er lädt sie von GitHub (siehe plugins/paket-release.sh).
Aufruf: python paket.py. Ergebnis: ../../weitergabe/Pummel-Party-Minigames-Installer.zip"""
import pathlib, zipfile
here = pathlib.Path(__file__).resolve().parent
out = here.parent.parent / 'weitergabe'


def crlf(name):
    return (here / name).read_text(encoding='utf-8-sig').replace('\r\n', '\n').replace('\n', '\r\n')


files = {
    'Installieren.cmd': crlf('Installieren.cmd').encode('ascii'),
    'Deinstallieren.cmd': crlf('Deinstallieren.cmd').encode('ascii'),
    'Dateien/Deinstaller.ps1': crlf('Deinstaller.ps1').encode('utf-8-sig'),
    'Dateien/Installer.ps1': crlf('Installer.ps1').encode('utf-8-sig'),  # Windows PowerShell liest Umlaute nur mit BOM richtig
}
for n, d in files.items():
    assert not any(w.encode() in d for w in (here.parent.parent / 'privat.txt').read_text(encoding='utf-8').split()), n  # privat.txt: Wörter, die nie mitgehen dürfen, liegt ausserhalb des Repos
z = out / 'Pummel-Party-Minigames-Installer.zip'
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as f:
    for n, d in files.items():
        f.writestr(n, d)
with zipfile.ZipFile(z) as f:
    assert f.testzip() is None
    print(z.name, z.stat().st_size // 1024, 'KB', f.namelist())
