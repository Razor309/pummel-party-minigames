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
  b.settings('details', { description: 'Schieße den Ball in das gegnerische Tor! Er fliegt immer von dir weg, also stell dich richtig hin. Wenn du die Schusstaste hältst, schießt du bei der nächsten Berührung, bist aber langsamer. Das Team, das zuerst drei Tore schießt oder am Ende führt, gewinnt. Bei Gleichstand entscheidet das nächste Tor.\nSchießen: Leertaste, linke Maustaste oder A\n<color=yellow>Jeder Spieler braucht das Scheibenkick-Plugin in derselben Version.</color>' });
  // Vorschaubild: gezeichnet mit plugins/haxball-plugin/vorschau.py, weil Fotos aus dem kleinen Editorfenster unscharf sind
  if (b.file('vorschau_scheibenkick')) { await b.import('vorschau_scheibenkick'); b.settings('details', { previewImage: b.assets.vorschau_scheibenkick }); } else console.log('Hinweis: noch kein Vorschaubild (assets/out/vorschau_scheibenkick.png)');
  const v = await b.finish(); console.log('MCP_Scheibenkick gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 500));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
