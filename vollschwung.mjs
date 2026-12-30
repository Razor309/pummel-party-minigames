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
  b.settings('details', { description: 'Vollschwung: Schlag den Ball mit dem Schläger! Jeder Treffer macht ihn schneller. Wen ein fremder Ball trifft, der ist raus. Letzter in der Halle gewinnt die Runde.\nTastatur: A/D laufen, Leertaste springen, J oder linke Maustaste schlagen (halten = aufladen), K oder rechte Maustaste stupsen, W/S zielen.\nController: X schlagen, B stupsen, A springen, linker Stick laufen und zielen.\nDer Ring um den Ball zeigt, wem er gehört. Dein eigener Ball ist gestrichelt umrandet und tut dir nichts.\nEnthält helle Blitze, abschaltbar in der Plugin-Konfiguration (WeisseBlitze).\nACHTUNG: Jeder Mitspieler braucht das Vollschwung-Plugin in derselben Version.\n\nFull Swing: hit the ball, every hit makes it faster. A foreign ball knocks you out. Every player needs the plugin.' });
  if (b.file('vorschau_vollschwung')) { await b.import('vorschau_vollschwung'); b.settings('details', { previewImage: b.assets.vorschau_vollschwung }); } else console.log('Hinweis: noch kein Vorschaubild (assets/out/vorschau_vollschwung.png)');
  const v = await b.finish(); console.log('MCP_Vollschwung gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 500));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
