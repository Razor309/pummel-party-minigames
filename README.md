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
- `tools/autoball-dev/`, `tools/yetitest/`: nur zum Entwickeln, nie an Mitspieler weitergeben

Die Plugins für Autoball und Slap Party 2 haben ein eigenes Repo, `pummel-party-autoball-plugin`. Es gehört als Ordner `plugins/` hierher und wird hier nicht mitversioniert.
