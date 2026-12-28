// Baut MCP_Sideswipe: fast leere Minigame-Mod, Arena, Autos und Ball kommen aus dem Plugin (plugins/sideswipe-plugin/). node sideswipe.mjs
import { connect } from './lib/pmcp.mjs'; import { Builder, PROPS } from './lib/build.mjs';
const m = await connect(); const t0 = Date.now(); const W = 34, H = 12; // Maße wie in der Plugin-Einstellung, nur für Kulisse und Vorschaubild
try {
  const b = await new Builder(m).open('MCP_Sideswipe'); await b.import('palette', 'hochhaus_1', 'hochhaus_2', 'hochhaus_3', 'hochhaus_4', 'wolke');
  const mat = await b.material('palette', { _MainTex: b.assets.palette, _Glossiness: 0.15, _Metallic: 0 });
  const g = b.obj('Boden', { pos: [0, -.5, 0] }); b.comp(g, 'ModBoxCollider', { size: { x: 60, y: 1, z: 12 } });
  for (let i = 0; i < 13; i++) b.obj('Haus', { prop: b.assets['hochhaus_' + (i * 7 % 4 + 1)], pos: [-54 + i * 9, -12 + (i * 5 % 4) * 2, 26 + (i % 3) * 8], rot: [0, (i % 5 - 2) * 5, 0], mat, col: 'None' });
  b.obj('Strasse', { prop: PROPS.cube, pos: [0, -14, 40], scale: [260, 1, 120], tint: '#2a2438', col: 'None' });
  b.spawns(Array.from({ length: 8 }, (_, i) => ({ pos: [(i % 2 ? 1 : -1) * (5 + (i >> 1) * 2), .05, 0], rot: [0, i % 2 ? -90 : 90, 0] })));
  b.settings('minigameSettings', { NumberOfRounds: 1, EndConditions: 'Timer', PlacementCondition: 'MostPoints', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: 120 });
  b.settings('playerSettings', { ChosenPlayerType: 'TopDown', canJump: true, canPunch: false, respawnEnabled: false, useHealth: false }); b.settings('playerSettings', { topDownCameraMode: 'Static', topDownCameraDistance: 20, topDownCameraViewAngle: 0, topDownCameraPositionOffset: { x: 0, y: H / 2, z: 0 } });
  b.settings('lighting', { preset: 'Evening' }); b.settings('music', { Music: await b.find('Action Music Loop', '', 'AudioClip'), MusicVolume: .3 });
  b.settings('details', { description: 'Autoball: Schieß den Ball ins gegnerische Tor! Blau gegen Orange, 2 Minuten.\nStick/WASD fahren und zielen, Springen zweimal = Doppelsprung, mit Richtung = Flip, "Item benutzen" halten = Boost. Air Roll: LB/Umschalt halten, halbe Rolle: LT/E.\nBoost füllt sich an Boden, Wand und Decke. Räder an den Ball = neuer Flip. Mit gutem Timing: Red, Purple, Gold und White Shot.\nACHTUNG: Jeder Mitspieler braucht das Autoball-Plugin in derselben Version.' });
  // Die Arena gibt es erst im laufenden Spiel. Deshalb: Spielfoto machen, tools/titel.py foto.png assets/out/vorschau_sideswipe.png "AUTOBALL" "...", dann neu bauen
  if (b.file('vorschau_sideswipe')) { await b.import('vorschau_sideswipe'); b.settings('details', { previewImage: b.assets.vorschau_sideswipe }); } else console.log('Hinweis: noch kein Vorschaubild (assets/out/vorschau_sideswipe.png)');
  const v = await b.finish(); console.log('MCP_Sideswipe gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 500));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
