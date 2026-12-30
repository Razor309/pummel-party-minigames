// Baut MCP_Slap_Party_2: Bühne und Runden. Bewegung, Schläge, Schild und Griff kommen aus dem Plugin (plugins/slapparty-plugin/). node slapparty2.mjs
import { connect } from './lib/pmcp.mjs'; import { Builder, PROPS, rgb } from './lib/build.mjs';
const m = await connect(); const t0 = Date.now();
try {
  const b = await new Builder(m).open('MCP_Slap_Party_2'); const H = [1, 2, 3, 4], A = b.assets;   // Modelle: assets/make_slapparty2.py
  await b.import('sp2_palette', 'sp2_dach', 'sp2_dachfenster', 'sp2_aufbauten', 'sp2_kette_kabel', 'sp2_kette_birnen', 'sp2_markise_1', 'sp2_markise_2', 'sp2_neonleiste', 'sp2_neon_slap', 'sp2_neon_party', 'sp2_tafel', 'sp2_mond', ...H.flatMap(n => ['sp2_haus_' + n, `sp2_haus_${n}_licht`]));
  const mat = await b.material('nacht', { _MainTex: A.sp2_palette, _Glossiness: 0.1, _Metallic: 0 });
  const glow = (name, hex, power) => { const c = rgb(hex); return b.material(name, { _Color: c, Emission: true, _EmissionColor: { r: c.r * power, g: c.g * power, b: c.b * power }, _Glossiness: 0 }); };
  const warm = await glow('licht_warm', '#e08a3c', .6), lamp = await glow('birnen', '#ffe2a0', 1.8), pink = await glow('neon_pink', '#ff3f9e', 1.7), cyan = await glow('neon_cyan', '#35d8ff', 1.6), far = await glow('fenster_fern', '#d98a4a', .55), moon = await glow('mond', '#fff1d0', .9);
  const set = (name, prop, pos, material = mat, more = {}) => b.obj(name, { prop: A[prop], pos, mat: material, col: 'None', ...(material === mat ? {} : { shadow: 'Off' }), ...more });
  // Maße müssen zu Stage in plugins/slapparty-plugin/src/Core/Rules.cs passen: 16 breit, seitliche Plattformen auf 2, mittlere auf 4,2
  set('Dach', 'sp2_dach', [0, 0, 0]); set('Dachfenster', 'sp2_dachfenster', [0, 0, 0], warm); const g = b.obj('Dach Boden', { pos: [0, -.5, 0] }); b.comp(g, 'ModBoxCollider', { size: { x: 16, y: 1, z: 6 } });
  for (const x of [-5.1, 5.1]) { set('Markise', 'sp2_markise_1', [x, 2, 0]); set('Leiste', 'sp2_neonleiste', [x, 2, 0], pink); }
  set('Markise M', 'sp2_markise_2', [0, 4.2, 0]); set('Leiste M', 'sp2_neonleiste', [0, 4.2, 0], cyan);
  set('Aufbauten', 'sp2_aufbauten', [0, 0, 0]); set('Kabel', 'sp2_kette_kabel', [0, 0, 0]); set('Birnen', 'sp2_kette_birnen', [0, 0, 0], lamp);
  set('Tafel', 'sp2_tafel', [0, 6.6, 9]); set('Schrift SLAP', 'sp2_neon_slap', [0, 8.35, 8.8], pink); set('Schrift PARTY', 'sp2_neon_party', [0, 7.05, 8.8], cyan);
  b.spawns(Array.from({ length: 8 }, (_, i) => ({ pos: [-6 + 12 * i / 7, .05, 0], rot: [0, i < 4 ? 90 : -90, 0] })));
  const house = (n, pos, rot, scale, light) => { set('Haus', 'sp2_haus_' + n, pos, mat, { rot, scale }); set('Fenster', `sp2_haus_${n}_licht`, pos, light, { rot, scale }); };
  for (let i = 0; i < 13; i++) house(i * 7 % 4 + 1, [-51 + i * 8.5, -19 + (i * 5 % 4) * 2, 22 + (i % 3) * 8], [0, (i % 5 - 2) * 5, 0], 1, i % 2 ? warm : far);
  for (let i = 0; i < 9; i++) house(i * 3 % 4 + 1, [-72 + i * 18, -14, 56 + (i % 2) * 8], [0, 0, 0], 1.35, far);
  set('Mond', 'sp2_mond', [-24, 27, 85], moon, { scale: 6 });
  b.obj('Strasse', { prop: PROPS.cube, pos: [0, -19, 40], scale: [240, 1, 110], tint: '#1d1a30', col: 'None' });
  const light = (name, pos, range, intensity, color) => { const l = b.obj(name, { kind: 'pointLight', pos }); b.set(l, 'ModLight', { range, intensity, color: rgb(color) }); };
  for (const x of [-7, 7]) light('Scheinwerfer', [x, 7, -7], 22, 1.2, '#ffe6c4');
  light('Neon pink', [-5, 5.5, 4], 11, 1.3, '#ff4fa8'); light('Neon cyan', [5, 5.5, 4], 11, 1.3, '#3fd0ff');
  b.settings('minigameSettings', { NumberOfRounds: 3, EndConditions: 'Timer, RemainingPlayersAlive', PlacementCondition: 'LastManStanding', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: 150, MinPlayersAlive: 1 });
  b.settings('playerSettings', { ChosenPlayerType: 'TopDown', canJump: true, canPunch: false, respawnEnabled: false, useHealth: false }); b.settings('playerSettings', { topDownCameraMode: 'Static', topDownCameraDistance: 20, topDownCameraViewAngle: 0, topDownCameraPositionOffset: { x: 0, y: 3, z: 0 } });
  b.settings('lighting', { preset: 'Evening' }); b.settings('music', { Music: await b.find('Rock Music', '', 'AudioClip'), MusicVolume: .3 });
  b.settings('details', { description: 'Slap Party 2: Prügle alle vom Dach! Je mehr Prozent, desto weiter fliegst du. Letzter auf dem Dach gewinnt die Runde.\nController: X leicht, Y stark (halten = aufladen), RB greifen, RT Schild und Ausweichen, B Spezial, A springen (zweimal).\nTastatur: WASD, Leertaste, J leicht, K stark, L greifen, Umschalt links Schild, I Spezial.\nGriff schlägt Schild, Schild schlägt Schlag, Schlag schlägt Griff.\nACHTUNG: Jeder Mitspieler braucht das Slap-Party-Plugin in derselben Version.' });
  // Spielfoto mit tools/titel.py beschriftet
  if (b.file('vorschau_slap_party_2')) { await b.import('vorschau_slap_party_2'); b.settings('details', { previewImage: b.assets.vorschau_slap_party_2 }); } else console.log('Hinweis: noch kein Vorschaubild (assets/out/vorschau_slap_party_2.png)');
  const v = await b.finish(); console.log('MCP_Slap_Party_2 gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 500));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
