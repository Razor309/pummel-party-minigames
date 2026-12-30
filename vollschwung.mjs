// Baut MCP_Vollschwung: fast leere Minigame-Mod. Halle, Ball, Schläger, Bild und Ton kommen aus dem Plugin (plugins/vollschwung-plugin/). node vollschwung.mjs
// TROCKEN=1: nur prüfen, ohne Spiel (tools/chamber-trocken.mjs)
import { Builder } from './lib/build.mjs';
const { connect } = await import(process.env.TROCKEN ? './tools/chamber-trocken.mjs' : './lib/pmcp.mjs');
const m = await connect(); const t0 = Date.now();
try {
  const b = await new Builder(m).open('MCP_Vollschwung');
  // Unsichtbarer Boden: für die Figuren, bis das Plugin sie führt, und für weggeflogene Körper
  const g = b.obj('Boden', { pos: [0, -.5, 0] }); b.comp(g, 'ModBoxCollider', { size: { x: 60, y: 1, z: 12 } });
  b.spawns(Array.from({ length: 8 }, (_, i) => ({ pos: [-7 + 2 * i, .05, 0], rot: [0, i < 4 ? 90 : -90, 0] })));      // die genauen Plätze setzt das Plugin nach Spielerzahl
  b.settings('minigameSettings', { NumberOfRounds: 3, EndConditions: 'Timer, RemainingPlayersAlive', PlacementCondition: 'LastManStanding', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: 90, MinPlayersAlive: 1 });
  b.settings('playerSettings', { ChosenPlayerType: 'TopDown', canJump: true, canPunch: false, respawnEnabled: false, useHealth: false }); b.settings('playerSettings', { topDownCameraMode: 'Static', topDownCameraDistance: 20, topDownCameraViewAngle: 0, topDownCameraPositionOffset: { x: 0, y: 3, z: 0 } });
  b.settings('lighting', { preset: 'Evening' }); b.settings('music', { MusicVolume: 0 });      // eigene Musik aus dem Plugin
  for (const x of [-6, 6]) { const l = b.obj('Scheinwerfer', { kind: 'pointLight', pos: [x, 5, -6] }); b.set(l, 'ModLight', { range: 20, intensity: 1.2, color: { r: 1, g: .95, b: .88, a: 1 } }); }
  b.settings('details', { description: 'Schlage den Ball auf die anderen Spieler! Mit jedem Schlag wird er schneller. Sei vorsichtig – wenn dich ein fremder Ball trifft, bist du raus. Dein eigener Ball mit dem gestrichelten Rand schadet dir nicht. Der letzte Überlebende gewinnt die Runde.\nSchlagen: linke Maustaste oder X (halten lädt auf). Stupsen: rechte Maustaste oder B\n<color=yellow>Enthält helle Blitze (abschaltbar). Jeder Spieler braucht das Vollschwung-Plugin in derselben Version.</color>' });
  if (b.file('vorschau_vollschwung')) { await b.import('vorschau_vollschwung'); b.settings('details', { previewImage: b.assets.vorschau_vollschwung }); } else console.log('Hinweis: noch kein Vorschaubild (assets/out/vorschau_vollschwung.png)');
  const v = await b.finish(); console.log('MCP_Vollschwung gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 500));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
