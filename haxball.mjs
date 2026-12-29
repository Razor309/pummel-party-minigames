// Baut MCP_Scheibenkick: fast leere Minigame-Mod, Feld, Scheiben und Ball kommen aus dem Plugin (plugins/haxball-plugin/). node haxball.mjs
import { connect } from './lib/pmcp.mjs'; import { Builder } from './lib/build.mjs';
const m = await connect(); const t0 = Date.now();
try {
  const b = await new Builder(m).open('MCP_Scheibenkick');
  // Die unsichtbaren Figuren stehen auf diesem Boden, das Feld schwebt 40 Einheiten darüber (Draw.Lift im Plugin)
  const g = b.obj('Boden', { pos: [0, -.5, 0] }); b.comp(g, 'ModBoxCollider', { size: { x: 40, y: 1, z: 20 } });
  b.spawns(Array.from({ length: 8 }, (_, i) => ({ pos: [(i % 2 ? 1 : -1) * (3 + (i >> 1) * 3), .05, 0], rot: [0, i % 2 ? -90 : 90, 0] })));
  // Nur "Timer": Uhr, Torlimit und Verlängerung führt das Plugin. Mit "ObtainPoints" bräche das Spiel die Siegerschrift ab.
  b.settings('minigameSettings', { NumberOfRounds: 1, EndConditions: 'Timer', PlacementCondition: 'MostPoints', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: 120 });
  b.settings('playerSettings', { ChosenPlayerType: 'TopDown', canJump: false, canPunch: false, respawnEnabled: false, useHealth: false }); b.settings('playerSettings', { topDownCameraMode: 'Static', topDownCameraDistance: 20, topDownCameraViewAngle: 0, topDownCameraPositionOffset: { x: 0, y: 40, z: 0 } });
  b.settings('music', { MusicVolume: 0 });      // das Original hat keine Musik
  b.settings('details', { description: 'Scheibenkick: Schieß den Ball ins gegnerische Tor! Rot gegen Blau, 2 Minuten oder 3 Tore.\nWASD oder Stick bewegen, Schießen mit Leertaste, linker Maustaste oder X, am Controller A, X oder RT.\nDer Ball fliegt immer von deiner Mitte durch seine Mitte. Wer die Schusstaste hält, wird langsamer und schießt bei der ersten Berührung.\nBei Gleichstand 30 Sekunden Verlängerung, das nächste Tor gewinnt.\nACHTUNG: Jeder Mitspieler braucht das Scheibenkick-Plugin in derselben Version.' });
  // Vorschaubild: gezeichnet mit plugins/haxball-plugin/vorschau.py, weil Fotos aus dem kleinen Editorfenster unscharf sind
  if (b.file('vorschau_scheibenkick')) { await b.import('vorschau_scheibenkick'); b.settings('details', { previewImage: b.assets.vorschau_scheibenkick }); } else console.log('Hinweis: noch kein Vorschaubild (assets/out/vorschau_scheibenkick.png)');
  const v = await b.finish(); console.log('MCP_Scheibenkick gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 500));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
