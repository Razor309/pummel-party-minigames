// Baut MCP_Waffenleiter (Vorbild „Gun Game“) aus gungame.params.json: node gungame.mjs [test]. Braucht das Plugin plugins/gungame-plugin: Ohne es gibt es keine Waffen.
// "test": Prüfstand MCP_Waffenleiter_Test, leere Fläche ohne Deckung. TROCKEN=1: nur prüfen, ohne Spiel (tools/chamber-trocken.mjs)
import fs from 'node:fs'; import { Builder, PROPS, rgb } from './lib/build.mjs'; import { GRUNDRISS, rects, wegpunkte, einstiege, STARTS } from './lib/chamber-arena.mjs';
const trocken = !!process.env.TROCKEN, { connect } = await import(trocken ? './tools/chamber-trocken.mjs' : './lib/pmcp.mjs');
const P = JSON.parse(fs.readFileSync(new URL('./gungame.params.json', import.meta.url))), test = process.argv.includes('test'), V = a => ({ x: a[0], y: a[1], z: a[2] });
const m = await connect(), t0 = Date.now();
try {
  const b = await new Builder(m).open(test ? P.testName : P.modName), F = ['tuerkis', 'gelb'];
  await b.import('gg_palette', ...P.weapons.map((_, i) => 'gg_waffe' + (i + 1)), 'gg_boden', 'gg_mauer', ...(test ? [] : [...F.flatMap(f => ['gg_kisten_' + f, 'gg_halb_' + f]), 'gg_zaun', 'gg_horizont']));
  const mat = await b.material('gg_palette', { _MainTex: b.assets.gg_palette, _Glossiness: .1, _Metallic: 0 });
  // Sieben Waffen. ItemPickupPriority trägt die Stufe: Daran erkennt das Plugin die Waffe und stellt Schaden, Pause und Streuung ein.
  // Bewusst ohne Aktion beim Ablegen: Auch wer stirbt, legt ab. Abhängige Felder nacheinander setzen, CanBeDropped zuletzt aus: sonst wirft man die Waffe versehentlich weg
  const waffen = [];
  for (const [i, w] of P.weapons.entries()) {
    const look = await b.prefab(w.name + '_Modell', 'empty', async r => { b.obj(w.name, { prop: b.assets['gg_waffe' + (i + 1)], parent: r, col: 'None', mat, scale: w.scale }); });
    waffen.push(await b.prefab('Waffe_' + (i + 1) + '_' + w.name, 'item', async r => {
      b.set(r, 'ModItem', { ItemType: 'Weapon' }); b.set(r, 'ModItem', { WeaponType: i === 6 ? 'Melee' : 'Gun' });
      b.set(r, 'ModItem', { ItemPrefab: look, ItemSlot: 'RightHand', ItemPickupPriority: i + 1, UniquePickup: true, HasLimitedUses: false, PickupSoundType: w.sound, HeldPositionOffset: V(w.position), HeldRotationOffset: V(w.rotation), CanBeDropped: true, DropOnDeath: true });
      b.set(r, 'ModItem', { DisappearWhenDropped: true }); b.set(r, 'ModItem', { CanBeDropped: false }); }));
  }
  // Ausgabestellen: tief unter dem Hof, niemand berührt sie. Das Plugin löst sie beim Host aus und nennt den Spieler als Source. Der Name „Ausgabe n“ gehört zur Abmachung mit dem Plugin
  waffen.forEach((w, i) => b.zone('Ausgabe ' + (i + 1), { pos: [i * 2 - 6, -40, 0], size: [.5, .5, .5] }, { Enter: [['GiveMinigameItem', { m_item: w }, 'Source']] }));
  // Hof: Boden, Zaun, Kistenstapel. Kollision als Quader, die Modelle füllen ihn genau aus. Grundriss, Startplätze und Wege sind die geprüften von „Letzte Kugel“
  const teil = (n, prop, pos, rot = 0, col = 'Box') => b.obj(n, { prop: b.assets[prop], pos, rot: [0, rot, 0], mat, col }), plan = test ? [] : GRUNDRISS, R = rects(plan), farbe = o => F[(o.x < 0) !== (o.z < 0) ? 1 : 0]; teil('Boden', 'gg_boden', [0, 0, 0]);
  for (const [r, f] of [[0, s => [s, 0, 12]], [90, s => [12, 0, s]], [180, s => [s, 0, -12]], [270, s => [-12, 0, s]]]) for (const s of [-9, -3, 3, 9]) teil('Aussenzaun', 'gg_mauer', f(s), r);
  for (const o of plan) teil(o.art === 'zaun' ? 'Zaun' : 'Kisten', o.art === 'zaun' ? 'gg_zaun' : `gg_${o.art === 'halb' ? 'halb' : 'kisten'}_${farbe(o)}`, [o.x, 0, o.z], (o.r || 0) + (o.gegen ? 180 : 0));
  if (!test) for (const [x, z, r] of [[0, 27, 0], [0, -27, 180], [27, 0, 90], [-27, 0, 270]]) teil('Horizont', 'gg_horizont', [x, -.4, z], r, 'None');
  b.obj('Umland', { prop: PROPS.cube, pos: [0, -.9, 0], scale: [160, 1, 160], tint: '#9ec876', col: 'None' });
  // Wegpunkte der Bots, danach die Verbindungen
  const { N, K } = wegpunkte(R), ids = N.map(([x, z]) => { const g = b.obj('Wegpunkt', { pos: [x, .5, z] }); b.comp(g, 'ModAINavigation'); return g; }); ids.forEach((g, i) => b.set(g, 'ModAINavigation', { ConnectedNodes: K[i].map(j => ids[j]) }));
  const E = test ? Array.from({ length: 12 }, (_, i) => { const a = i * 150 * Math.PI / 180; return { x: 9 * Math.sin(a), z: 9 * Math.cos(a), r: i * 150 + 180 }; }) : einstiege(R), at = e => ({ pos: [e.x, .05, e.z], rot: [0, e.r % 360, 0] });
  b.spawns((test ? E.slice(0, 8) : STARTS).map(at), { SpawnUsageType: 'InitialSpawn' }); for (const e of E) { const g = b.obj('Wiedereinstieg', { kind: 'playerSpawn', ...at(e) }); b.set(g, 'ModPlayerSpawn', { SpawnShape: 'Point', SpawnUsageType: 'Respawn', Advanced: true }); }
  // Regeln. Punkte vergibt nur das Plugin: ein Punkt je Kill. Aus den Siegpunkten liest es, wie viele Waffen zwei Kills brauchen (7 + Anzahl). Keine Faust, das Messer kommt vom Plugin
  b.settings('minigameSettings', { NumberOfRounds: P.round.rounds, EndConditions: 'Timer, ObtainPoints', PlacementCondition: 'MostPoints', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: P.round.durationSeconds, PointsToWin: P.weapons.length + P.round.doubleKillWeapons });
  b.settings('playerSettings', { ChosenPlayerType: P.camera, movementSpeed: P.player.speed, canJump: P.player.jump, canPunch: false, respawnEnabled: true, useHealth: true }); b.settings('playerSettings', { health: P.player.health, showHealthBar: true, respawnTime: P.respawn.seconds, respawnInvulnerableTime: P.respawn.invulnerableSeconds });
  b.settings('lighting', { preset: 'Custom' }); b.settings('lighting', { stars: false, topColor: rgb('#5fb4ee'), horizonColor: rgb('#d4ecfa'), groundColor: rgb('#c8d8b0'), haloColor: rgb('#fff2cc'), haloExponent: 20, haloStrength: .5, globalLightEnabled: true, ambientMode: 'Color', fog: false }); b.settings('lighting', { globalLightRotation: V([50, -40, 0]), globalLightColor: rgb('#fff0d8'), globalLightIntensity: 1.05, globalLightShadows: 'Soft', ambientSkyColor: rgb('#9fb0c4') });
  b.settings('music', { Music: await b.find('Action Music Loop', '', 'AudioClip'), MusicVolume: P.volumes.music });
  b.settings('details', { description: `Waffenleiter: Abschüsse bringen dir die nächste Waffe. Für die ersten ${P.round.doubleKillWeapons} Waffen brauchst du je zwei, danach einen. Sieben Waffen, die letzte ist das goldene Messer. Wer damit trifft, gewinnt.\nDas Messer in der Tasche: rechte Maustaste, V, rechter Stick oder RB. Ein Stich tötet sofort und wirft den Gegner eine Waffe zurück. Dich bringt er nicht weiter, und danach kannst du kurz nicht schießen.\nNach ${P.round.durationSeconds} s gewinnt, wer am weitesten oben steht.\nAlle Mitspieler brauchen das Plugin „Waffenleiter“. Ohne Plugin gibt es keine Waffen.` });
  if (!test && !trocken) await b.preview('vorschau_waffenleiter', [[-9.6, 1.9, .3], [2, 1.3, -.2]], 'WAFFENLEITER', 'Sieben Waffen. Ein goldenes Messer.', '#ffcc38', () => { [[1, -7.6, 1.15, .75], [4, -7.2, 1.5, .1], [7, -7.4, 1.95, -.55]].forEach(([n, x, y, z]) => b.obj('Foto', { prop: b.assets['gg_waffe' + n], pos: [x, y, z], rot: [-12, 0, 0], scale: 1.7, mat, col: 'None' })); });
  const v = await b.finish(); console.log(b.name, 'gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 700));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
