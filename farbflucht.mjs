// Baut MCP_Farbflucht: fast leere Minigame-Mod, Strecke, Bild und Regeln kommen aus dem Plugin (plugins/farbflucht-plugin/). node farbflucht.mjs
// TROCKEN=1: nur prüfen, ohne Spiel (tools/chamber-trocken.mjs)
import { Builder } from './lib/build.mjs'; const { connect } = await import(process.env.TROCKEN ? './tools/chamber-trocken.mjs' : './lib/pmcp.mjs');
const m = await connect(); const t0 = Date.now();
try {
  const b = await new Builder(m).open('MCP_Farbflucht');
  // Nur zum Hinstellen beim Laden: Das Plugin setzt die Figuren sofort in ihre Startboxen. Der Boden hat keine sichtbare Fläche.
  const g = b.obj('Boden', { pos: [0, -.5, 0] }); b.comp(g, 'ModBoxCollider', { size: { x: 40, y: 1, z: 20 } });
  b.spawns(Array.from({ length: 8 }, (_, i) => ({ pos: [i * 1.5 - 5, .05, 0], rot: [0, 90, 0] })));
  // Eine Runde für das Spiel, die vier Rennen führt das Plugin. Nur "Timer": Das Plugin hält die Uhr an und beendet sie am Schluss.
  b.settings('minigameSettings', { NumberOfRounds: 1, EndConditions: 'Timer', PlacementCondition: 'MostPoints', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: 120 });
  b.settings('playerSettings', { ChosenPlayerType: 'TopDown', canJump: true, canPunch: false, respawnEnabled: false, useHealth: false }); b.settings('playerSettings', { topDownCameraMode: 'Static', topDownCameraDistance: 20, topDownCameraViewAngle: 0, topDownCameraPositionOffset: { x: 17, y: 8, z: 0 } });
  b.settings('music', { MusicVolume: 0 });      // die Musik im Takt der Farben spielt das Plugin
  b.settings('details', { description: 'Farbflucht: Renn zur Trophäe! Hat der Hintergrund die Farbe deines Balkens, ist er weg. Schwarz ist immer fest.\nA und D oder Stick laufen, Leertaste oder A springen, in der Luft noch einmal.\nJ, linke Maustaste oder X schlagen, mit W oder S (Stick) nach oben oder unten. Der Schlag nach oben hebt dich ein Stück höher.\nWer hinunterfällt oder zu weit zurückbleibt, ist für diese Runde raus. Vier Runden, 3 Punkte für die Trophäe, 2 und 1 für die Nächsten.\nACHTUNG: Jeder Mitspieler braucht das Farbflucht-Plugin in derselben Version.' });
  // Spielfoto mit tools/titel.py beschriftet
  if (b.file('vorschau_farbflucht')) { await b.import('vorschau_farbflucht'); b.settings('details', { previewImage: b.assets.vorschau_farbflucht }); } else console.log('Hinweis: noch kein Vorschaubild (assets/out/vorschau_farbflucht.png)');
  const v = await b.finish(); console.log('MCP_Farbflucht gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 500));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
