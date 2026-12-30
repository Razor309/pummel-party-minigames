// Baut MCP_Pfeilhagel: fast leere Minigame-Mod, Arena, Pfeile und Anzeige kommen aus dem Plugin (plugins/pfeilhagel-plugin/). node pfeilhagel.mjs
import { connect } from './lib/pmcp.mjs'; import { Builder, rgb } from './lib/build.mjs';
const m = await connect(); const t0 = Date.now();
try {
  const b = await new Builder(m).open('MCP_Pfeilhagel');
  // Hier erscheinen die Figuren. Die Arena schwebt 40 Einheiten darüber (Painter.Lift im Plugin), wer ausgeschieden ist, wartet hier unten.
  const g = b.obj('Boden', { pos: [0, -.5, 0] }); b.comp(g, 'ModBoxCollider', { size: { x: 40, y: 1, z: 20 } });
  b.spawns(Array.from({ length: 8 }, (_, i) => ({ pos: [(i % 2 ? 1 : -1) * (3 + (i >> 1) * 3), .05, 0], rot: [0, i % 2 ? -90 : 90, 0] })));
  // Licht nur für die Figuren, das Bild der Arena leuchtet selbst
  const light = (name, pos, range, intensity, color) => { const l = b.obj(name, { kind: 'pointLight', pos }); b.set(l, 'ModLight', { range, intensity, color: rgb(color) }); };
  for (const x of [-14, 0, 14]) { light('Licht oben', [x, 60, -9], 30, .9, '#fff2dc'); light('Licht unten', [x, 45, -9], 26, .7, '#dfeaff'); }
  // Nur "Timer": Runden, Punkte und Ende führt das Plugin
  b.settings('minigameSettings', { NumberOfRounds: 1, EndConditions: 'Timer', PlacementCondition: 'MostPoints', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: 180 });
  b.settings('playerSettings', { ChosenPlayerType: 'TopDown', canJump: false, canPunch: false, respawnEnabled: false, useHealth: false }); b.settings('playerSettings', { topDownCameraMode: 'Static', topDownCameraDistance: 20, topDownCameraViewAngle: 0, topDownCameraPositionOffset: { x: 0, y: 52, z: 0 } });
  b.settings('music', { Music: await b.find('Rock Music', '', 'AudioClip'), MusicVolume: .2 });
  b.settings('details', { description: 'Pfeilhagel: Bogenduell im alten Gewächshaus! Jeder Treffer zählt einen Punkt, wer sich selbst erledigt oder erfriert, verliert einen.\nJeder hat nur drei Pfeile. Heb verschossene wieder auf, fang fremde mit Ausweichen aus der Luft oder spring anderen auf den Kopf.\nWASD oder Stick bewegen und zielen, Leertaste oder A springen, J, X oder linke Maustaste schießen (halten zielt, loslassen schießt), Umschalt, K oder rechte Maustaste ausweichen und fangen. Controller: X schießen, RT oder RB ausweichen.\nDie Ränder sind verbunden: rechts hinaus, links herein. Nach 15 Sekunden kommt der Frost.\nACHTUNG: Jeder Mitspieler braucht das Pfeilhagel-Plugin in derselben Version.\n\nArrow Hail: archery duel in an old greenhouse. Every hit scores one point. Pick arrows up again or catch them by dodging. The edges are connected. Every player needs the plugin in the same version.' });
  // Vorschaubild: gezeichnet mit plugins/pfeilhagel-plugin/titelbild.py
  if (b.file('vorschau_pfeilhagel')) { await b.import('vorschau_pfeilhagel'); b.settings('details', { previewImage: b.assets.vorschau_pfeilhagel }); } else console.log('Hinweis: noch kein Vorschaubild (assets/out/vorschau_pfeilhagel.png)');
  const v = await b.finish(); console.log('MCP_Pfeilhagel gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 500));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
