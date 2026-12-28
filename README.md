# Pummel Party: Minigames

Baut die Minigames für den Mod-Editor von Pummel Party 1.14.1k. Jedes Skript baut seine Mod über die lokale Anbindung `pummel-party-mcp` im geöffneten Mod-Editor.

| Skript | Mod |
|---|---|
| `moorhuhn.mjs` | `MCP_Moorhuhn_A`, `MCP_Moorhuhn_B` |
| `slapcity.mjs` | `MCP_Slap_City` (Slap Party) |
| `yeti.mjs weit`, `yeti.mjs orca` | `MCP_Yeti_Weitschlag`, `MCP_Yeti_OrcaSlap` |
| `slapparty2.mjs` | `MCP_Slap_Party_2` (braucht das Plugin) |
| `sideswipe.mjs` | `MCP_Sideswipe` (Autoball, braucht das Plugin) |

- `*.params.json`: Werte zum Einstellen
- `lib/`: Verbindung zum Editor und Baukasten
- `assets/`: selbst erzeugte Modelle, Bilder und Töne (`make_assets.py`, `make_slapparty2.py`), Ergebnisse in `assets/out/`
- `tools/`: Helfer zum Testen, Messen und für die Anleitung
- `tools/autoball-dev/`, `tools/yetitest/`: nur zum Entwickeln, nie an Mitspieler weitergeben

Die Plugins für Autoball und Slap Party 2 haben ein eigenes Repo, `pummel-party-autoball-plugin`. Es gehört als Ordner `plugins/` hierher und wird hier nicht mitversioniert.
