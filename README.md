# Pummel Party: Minigames

Baut die Minigames für den Mod-Editor von Pummel Party 1.14.1k. Jedes Skript baut seine Mod über die lokale Anbindung `pummel-party-mcp` im geöffneten Mod-Editor.

| Skript | Mod |
|---|---|
| `moorhuhn.mjs` | `MCP_Moorhuhn_A`, `MCP_Moorhuhn_B` |
| `slapcity.mjs` | `MCP_Slap_City` (Slap Party) |
| `yeti.mjs weit`, `yeti.mjs orca` | `MCP_Yeti_Weitschlag`, `MCP_Yeti_OrcaSlap` |
| `slapparty2.mjs` | `MCP_Slap_Party_2` (braucht das Plugin) |
| `sideswipe.mjs` | `MCP_Sideswipe` (Autoball, braucht das Plugin) |
| `hoops.mjs` | `MCP_Hoops` (Autokorb, braucht das Autoball-Plugin ab 0.4.0) |
| `chamber.mjs`, `chamber.mjs test` | `MCP_Letzte_Kugel` und der Prüfstand `MCP_Letzte_Kugel_Test` (ohne Plugin) |
| `dodgeball.mjs` | `MCP_Dodgeball` (braucht das Plugin) |
| `blobvolley.mjs` | `MCP_Blob_Volley` (braucht das Plugin) |
| `haxball.mjs` | `MCP_Scheibenkick` (braucht das Plugin) |
| `rotlicht.mjs test` | der Prüfstand `MCP_Eulenblick_Test` (Rotes Licht, grünes Licht, ohne Plugin) |
| `rotlicht.mjs`, `rotlicht.mjs punkte` | `MCP_Eulenblick` und die Fassung ohne Gitter `MCP_Eulenblick_Punkte` zum Prüfen von Ziel und Punkten |
| `farbflucht.mjs` | `MCP_Farbflucht` (Runbow, braucht das Plugin) |
| `gungame.mjs`, `gungame.mjs test` | `MCP_Waffenleiter` und der Prüfstand `MCP_Waffenleiter_Test` (Gun Game, braucht das Plugin) |
| `pfeilhagel.mjs` | `MCP_Pfeilhagel` (TowerFall, braucht das Plugin) |
| `vollschwung.mjs` | `MCP_Vollschwung` (Lethal League, braucht das Plugin) |

- `*.params.json`: Werte zum Einstellen
- `lib/`: Verbindung zum Editor und Baukasten
- `assets/`: selbst erzeugte Modelle, Bilder und Töne (`make_assets.py`, `make_slapparty2.py`), Ergebnisse in `assets/out/`
- `tools/`: Helfer zum Testen, Messen und für die Anleitung
- `installer/`: Installationsassistent für Mitspieler, siehe unten
- `tools/autoball-dev/`, `tools/yetitest/`, `tools/onlinetest/`: nur zum Entwickeln, nie an Mitspieler weitergeben

Die Plugins für Autoball und Slap Party 2 haben ein eigenes Repo, `pummel-party-autoball-plugin`. Es gehört als Ordner `plugins/` hierher und wird hier nicht mitversioniert.

## Installationsassistent

Ein Windows-Assistent in vier Schritten für neue Mitspieler. Er sucht den Spielordner über Steam, lädt BepInEx 5.4.23.5 (mit Prüfsumme) und das neueste Plugin-Paket von GitHub, installiert beides und öffnet die Steam-Kollektion. „Alle abonnieren“ klickt jeder selbst.

| Datei in `installer/` | Zweck |
|---|---|
| `Installer.ps1` | der Assistent (Windows PowerShell 5.1) |
| `Installieren.cmd` | startet ihn per Doppelklick |
| `Deinstaller.ps1`, `Deinstallieren.cmd` | entfernen unsere Plugins samt Einstellungen und BepInEx. Liegen fremde Plugins im Spielordner, bleiben sie und BepInEx stehen |
| `paket.py` | packt alles nach `../weitergabe/Pummel-Party-Minigames-Installer.zip`, ohne die Plugins |
| `test.ps1` | prüft das fertige Paket an nachgebauten Spielordnern |

**Neue Plugin-Version verteilen:** Der Assistent bleibt gleich, es braucht nur ein neues Release im Plugin-Repo. Mitspieler starten dann „Installieren“ noch einmal. Der letzte Befehl veröffentlicht sofort für alle:

```bash
cd plugins
python paket-alle.py
bash paket-release.sh ../../weitergabe/Minigame-Plugins-<Datum>.zip               # nur prüfen
bash paket-release.sh ../../weitergabe/Minigame-Plugins-<Datum>.zip --ausfuehren  # veröffentlichen
```

Der Assistent nimmt immer das neueste Release (`releases/latest`) mit der Datei `Minigame-Plugins.zip`. Andere Releases im Plugin-Repo deshalb nur mit `--latest=false` anlegen. Welche Dateien zum Paket gehören, steht in `Minigame-Plugins.txt`: Danach entfernt ein Update weggefallene Plugins, und der Deinstaller weiß, was er löschen darf.

**Assistent selbst geändert:** neu packen, prüfen und die ZIP neu verteilen:

```powershell
python installer/paket.py
powershell -NoProfile -STA -ExecutionPolicy Bypass -File installer/test.ps1 -Arbeit $env:TEMP
```

`test.ps1` braucht das installierte Spiel mit BepInEx und liest es nur. Die Downloads selbst werden darin nicht ausgeführt, nur die Adressen, die Prüfsumme von BepInEx und die Größe des Plugin-Pakets werden abgefragt.

## Lizenz

[PolyForm Noncommercial 1.0.0](LICENSE.md): Du darfst alles hier nutzen, ändern und weitergeben, aber nicht kommerziell. Gib dabei die Lizenz und die Zeile „Required Notice“ mit.

Inoffizielles Fanprojekt. Pummel Party, BepInEx und die Spiele, die als Vorbild dienten, gehören ihren jeweiligen Rechteinhabern und fallen nicht unter diese Lizenz.
