// Baut MCP_Hoops (Autokorb): leere Minigame-Mod, Halle, Körbe, Autos und Ball kommen aus dem Plugin (plugins/sideswipe-plugin/, ab 0.4.0). node hoops.mjs
import { connect } from './lib/pmcp.mjs'; import { Builder } from './lib/build.mjs';
const m = await connect(); const t0 = Date.now(); const H = 11.5; // Höhe wie in der Plugin-Einstellung, nur für die Kamera ohne Plugin
try {
  const b = await new Builder(m).open('MCP_Hoops');
  const g = b.obj('Boden', { pos: [0, -.5, 0] }); b.comp(g, 'ModBoxCollider', { size: { x: 60, y: 1, z: 12 } });
  b.spawns(Array.from({ length: 8 }, (_, i) => ({ pos: [(i % 2 ? 1 : -1) * (4 + (i >> 1) * 2), .05, 0], rot: [0, i % 2 ? -90 : 90, 0] })));
  b.settings('minigameSettings', { NumberOfRounds: 1, EndConditions: 'Timer', PlacementCondition: 'MostPoints', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: 150 });
  b.settings('playerSettings', { ChosenPlayerType: 'TopDown', canJump: true, canPunch: false, respawnEnabled: false, useHealth: false }); b.settings('playerSettings', { topDownCameraMode: 'Static', topDownCameraDistance: 20, topDownCameraViewAngle: 0, topDownCameraPositionOffset: { x: 0, y: H / 2, z: 0 } });
  b.settings('lighting', { preset: 'Evening' }); b.settings('music', { Music: await b.find('Action Music Loop', '', 'AudioClip'), MusicVolume: .3 });
  b.settings('details', { description: 'Wirf den Ball mit deinem Auto von oben in den gegnerischen Korb! Sei vorsichtig – von unten und durch das Netz zählt er nicht. Halte „Gegenstand benutzen“ gedrückt, um zu boosten. Das Team mit den meisten Körben am Ende gewinnt.\nDoppelsprung: zweimal springen (mit Richtung für einen Flip)\nAir Roll: linke Umschalttaste oder LB halten. Halbe Rolle: E oder LT\n<color=yellow>Jeder Spieler braucht das Autoball-Plugin (ab 0.4.0) in derselben Version.</color>' });
  // Die Halle gibt es erst im laufenden Spiel. Deshalb: Spielfoto machen, tools/titel.py foto.png assets/out/vorschau_hoops.png "AUTOKORB" "...", dann neu bauen
  if (b.file('vorschau_hoops')) { await b.import('vorschau_hoops'); b.settings('details', { previewImage: b.assets.vorschau_hoops }); } else console.log('Hinweis: noch kein Vorschaubild (assets/out/vorschau_hoops.png)');
  const v = await b.finish(); console.log('MCP_Hoops gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 500));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
