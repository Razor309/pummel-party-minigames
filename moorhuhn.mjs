// Baut MCP_Moorhuhn_A und MCP_Moorhuhn_B aus moorhuhn.params.json: node moorhuhn.mjs [A|B|A B]
import fs from 'node:fs'; import { connect } from './lib/pmcp.mjs'; import { Builder, PROPS, rnd } from './lib/build.mjs'; import { variant, balance, SPAWNER_DELAY, KILL_DELAY } from './lib/moorhuhn-balance.mjs';
const P = JSON.parse(fs.readFileSync(new URL('./moorhuhn.params.json', import.meta.url))); const which = process.argv.slice(2).length ? process.argv.slice(2) : ['B', 'A'];
const LOOK = { large: 'huhn_braun', medium: 'huhn_weiss', small: 'kueken', friendly: 'ferkel' }; const W = 6, N = P.round.lanes; // SPAWNER_DELAY: Spawner-Pause ist im Editor fest (0,5 s) und per MCP nicht änderbar
const ROWS = [{ z: 9, y: 0, x: [-1.7, 1.7] }, { z: 13, y: 1.1, x: [-2, 0, 2] }, { z: 17, y: 2.2, x: [-1.9, 0, 1.9] }];
const m = await connect();
async function build(v) {
  const cfg = variant(P, v), { weapon, spawning } = cfg, bal = balance(P, cfg), t0 = Date.now(), b = await new Builder(m).open(cfg.modName);
  await b.import('palette', ...Object.values(LOOK), 'theke', 'terrasse', 'bretterwand', 'gackern', 'piep', 'quiek', 'plopp');
  const mat = await b.material('palette', { _MainTex: b.assets.palette, _Glossiness: 0.1, _Metallic: 0 });
  const A = {}; for (const [k, n, g] of [['gun', 'Rifle DoubleBarrel 01'], ['hay', 'Hay Bale Square 02'], ['hayR', 'Hay Bale Round 02'], ['barrel', 'Barrel 01', '1b2d'], ['cart', 'CartHay 01'], ['coop', 'Chicken Coop 01'], ['scare', 'Scarecrow 01'], ['pump', 'Pumpkin 01 L'], ['fence', 'Fence 03', '6924'], ['tree', 'Tree 01', '0ba3'], ['tree2', 'Tree 01', '0ef4'], ['hill', 'MountainGrass 01'], ['hill2', 'MountainGrass 02'], ['sun', 'Sunflower 01', '6d55']]) A[k] = await b.find(n, g);
  const reload = await b.find('Shotgun Reload', '', 'AudioClip');
  // Punkteschilder, die nach einem Treffer aufsteigen
  const text = {}; for (const t of P.targets) text[t.id] = await b.prefab('Punkte_' + t.id, 'empty', async root => {
    const g = b.obj('Text', { kind: 'text', parent: root }); b.set(g, 'ModText', { Text: (t.points > 0 ? '+' : '') + t.points, FontSize: t.points >= 50 ? 20 : 14, Color: t.points < 0 ? { r: 1, g: .25, b: .2, a: 1 } : t.points >= 50 ? { r: 1, g: .8, b: .1, a: 1 } : { r: 1, g: 1, b: 1, a: 1 }, OutlineThickness: 0.3 });
    b.logic(root, 'Start', [['PlayTweenAnimation', { m_tweenType: 'LocalPosition', m_easeType: 'easeOutQuad', m_time: 0.7, m_startValueType: 'Current', m_endValueType: 'Specific', m_endValue: { x: 0, y: 1.5, z: 0 } }, 'Advanced', [g]], ['Wait', { m_seconds: 0.8 }], ['Kill', null, 'Receiver']]);
  });
  // Ziele: Wurzel steuert Auf/Ab, Kind trägt Modell und Treffer
  const pf = {}; for (const t of P.targets) pf[t.id] = await b.prefab('Ziel_' + t.id, 'empty', async root => {
    const down = -(1.95 * t.scale + 0.9); const g = b.obj(t.id, { prop: b.assets[LOOK[t.id]], parent: root, pos: [0, down, 0], rot: [0, 180, 0], scale: t.scale, mat });
    const move = (y, s, e) => ['PlayTweenAnimation', { m_tweenType: 'LocalPosition', m_easeType: e, m_time: s, m_startValueType: 'Current', m_endValueType: 'Specific', m_endValue: { x: 0, y, z: 0 } }, 'Advanced', [g]];
    const I = bal.interval, w = x => Math.max(0.05, +(x - SPAWNER_DELAY).toFixed(2));
    b.logic(root, 'Start', [['Wait', { m_seconds: rnd(w(I.min), w(I.max)) }], ['PlaySound', { m_clip: b.assets[t.id === 'small' ? 'piep' : 'plopp'], m_volume: t.id === 'small' ? 0.5 : 0.25 }, 'Receiver'], move(0, spawning.riseSeconds, 'easeOutBack'), ['Wait', { m_seconds: spawning.riseSeconds + t.upSeconds }], move(down, spawning.sinkSeconds, 'easeInQuad'), ['Wait', { m_seconds: spawning.sinkSeconds + KILL_DELAY }], ['Kill', null, 'Receiver']]);
    // refillOnHit false: Treffer blendet nur das Modell aus, die Wurzel läuft ihre Zeit ab. So bringt ein Abschuss keinen schnelleren Nachschub
    // Change Score muss die erste Aktion sein, sonst zählt der letzte Schuss des Magazins nicht
    b.logic(g, 'WeaponHit', [['ChangeScore', { m_operation: 'Add', m_value: t.points }, 'Source'], ['PlaySound', { m_clip: b.assets[t.id === 'friendly' ? 'quiek' : 'gackern'], m_volume: 0.8 }, 'Receiver'], ['SpawnEffect', { m_effectType: t.id === 'friendly' ? 'Blood' : t.points >= 50 ? 'Sparkles' : 'Confetti' }, 'Receiver'], ['SpawnPrefab', { m_prefabs: [text[t.id]], m_targetPositionOffset: { x: 0, y: 1.2 * t.scale, z: 0 }, m_targetRotationOffset: { x: 0, y: 180, z: 0 } }, 'Receiver'], spawning.refillOnHit ? ['Kill', null, 'Advanced', [root]] : ['SetActive', { m_newState: 'Disabled' }, 'Advanced', [g]]], { m_hitType: 'Projectile' });
  });
  const model = await b.prefab('Flinte_Modell', 'empty', async root => { b.obj('Flinte', { prop: A.gun, parent: root, col: 'None' }); });
  const gun = await b.prefab('Flinte', 'item', async (root, guid) => {
    b.set(root, 'ModItem', { ItemType: 'Weapon', WeaponType: 'Gun' }); b.set(root, 'ModItem', { Cooldown: weapon.cooldownSeconds, HasLimitedUses: true, CanBeDropped: true, UniquePickup: true, ItemPrefab: model }); b.set(root, 'ModItem', { DropAfterUses: weapon.shotsPerMagazine, DisappearWhenDropped: true });
    const at = { guid: root, component: 'ModItem', trigger: 'OnDropTrigger' }; b.act(at, 'PlaySound', { m_clip: reload, m_volume: 0.6 }, 'Source'); b.act(at, 'Wait', { m_seconds: weapon.reloadSeconds }); b.act(at, 'GiveMinigameItem', { m_item: guid }, 'Source');
  });
  // Landschaft
  b.obj('Wiese', { prop: PROPS.cube, pos: [0, -.55, 6], scale: [90, 1, 44], tint: '#6aa84f' }); b.obj('Weg', { prop: PROPS.cube, pos: [0, -.53, .2], scale: [W * N + 4, 1, 3.4], tint: '#b98a55' });
  for (const r of ROWS.slice(1)) b.obj('Terrasse', { prop: b.assets.terrasse, pos: [0, r.y, r.z - 1.7], mat }); b.obj('Hinterland', { prop: PROPS.cube, pos: [0, ROWS[2].y - .6, 40], scale: [120, 1, 42], tint: '#5c9646' });
  const X = i => (i - (N - 1) / 2) * W; const pool = P.targets.flatMap(t => Array(Math.max(1, Math.round(t.weight / 4))).fill(pf[t.id])); let k = 0; const cover = [A.hay, A.hayR, A.barrel];
  for (let i = 0; i < N; i++) {
    const pts = []; for (const r of ROWS) for (const dx of r.x) {
      pts.push(b.obj('Platz', { pos: [X(i) + dx, r.y + .75, r.z] })); const c = cover[k++ % 3]; b.obj('Deckung', { prop: c, pos: [X(i) + dx, r.y, r.z - .85], rot: [0, c === A.hay ? 0 : 40 * k, 0], scale: c === A.barrel ? .9 : 1.05 });
    }
    const s = b.obj('Spawner ' + (i + 1), { pos: [X(i), 0, 8] }); b.comp(s, 'ModSpawner', { Prefabs: pool, Type: 'SpawnOnDestruction', LocationType: 'OnTargets' }); b.set(s, 'ModSpawner', { SpawnPoints: pts, SpawnCount: spawning.targetsPerLane });
    b.obj('Theke', { prop: b.assets.theke, pos: [X(i), -.15, 1.5], mat, col: 'None' });
  }
  for (let i = 0; i <= N; i++) { const x = X(i) - W / 2; if (cfg.laneWalls) b.obj('Trennwand', { prop: b.assets.bretterwand, pos: [x, 0, 7.6], scale: [1, 1.12, 1], mat }); else { b.obj('Sichtschutz', { prop: b.assets.bretterwand, pos: [x, 0, .1], scale: [1, .45, .1], mat }); } }
  // Kulisse
  for (const [n, x, z, s, ry] of [['coop', -15, 23.5, 1.5, 200], ['cart', 6, 23, 1.4, 60], ['scare', -4, 22.5, 1.6, 180], ['scare', 17, 22.5, 1.6, 170], ['coop', 22, 24, 1.3, 160], ['cart', -23, 23, 1.3, 300]]) b.obj('Deko', { prop: A[n], pos: [x, ROWS[2].y - .1, z], rot: [0, ry, 0], scale: s, col: 'None' });
  for (let i = 0; i < 22; i++) b.obj('Baum', { prop: i % 3 ? A.tree : A.tree2, pos: [-42 + i * 4, ROWS[2].y - .1, 27 + (i * 7 % 5) * 1.6], rot: [0, i * 77, 0], scale: 1.2 + (i * 3 % 4) * .15, col: 'None' });
  for (let i = 0; i < 16; i++) b.obj('Sonnenblume', { prop: A.sun, pos: [-26 + i * 3.4, ROWS[2].y - .1, 20.2 + (i % 3) * .5], rot: [0, 180 + i * 20, 0], scale: 1.2, col: 'None' });
  for (const [h, x, s] of [['hill', -45, 1], ['hill2', 0, 1.2], ['hill', 45, 1.1]]) b.obj('Berg', { prop: A[h], pos: [x, 0, 85], scale: s, col: 'None' });
  // Spieler von der Mitte aus auf die Bahnen verteilen
  const order = Array.from({ length: N }, (_, i) => i).sort((p, q) => Math.abs(X(p)) - Math.abs(X(q)) || p - q); b.spawns(order.map(i => ({ pos: [X(i), .05, 0] })));
  b.player('onFirstSpawnTrigger', [['GiveMinigameItem', { m_item: gun }, 'Receiver']]);
  b.settings('minigameSettings', { NumberOfRounds: P.round.rounds, EndConditions: 'Timer', PlacementCondition: 'MostPoints', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: P.round.durationSeconds });
  b.settings('playerSettings', { ChosenPlayerType: 'ThirdPerson', movementSpeed: 0, canJump: false, canPunch: false, useHealth: true }); b.settings('playerSettings', { health: 1000, showHealthBar: false });
  b.settings('lighting', { preset: 'Day' }); b.settings('music', { Music: await b.find('Shiny Tech', '', 'AudioClip'), MusicVolume: 0.2, Ambience: await b.find('Farm Ambience', '', 'AudioClip'), AmbienceVolume: 0.5 });
  const by = Object.fromEntries(P.targets.map(t => [t.id, t.points]));
  b.settings('details', { description: `Moorhuhnschießen! Ziele mit der Maus und schieß auf alles, was gackert.\nBraunes Huhn +${by.large}, weißes Huhn +${by.medium}, Küken +${by.small}. Finger weg vom Ferkel: ${by.friendly} Punkte!\n${weapon.shotsPerMagazine} Schuss, dann ${weapon.reloadSeconds} s nachladen. ${cfg.laneWalls ? 'Jede Bahn ist abgetrennt: Hier zählen nur deine eigenen Hühner.' : 'Keine Wände: Klau den anderen ruhig ihre Hühner.'}` });
  await b.preview('vorschau_' + cfg.modName.slice(4).toLowerCase(), [[X(3) - 1, 2.6, 3.2], [X(3) + 1.5, 2.1, 13]], 'MOORHUHNSCHIESSEN', cfg.laneWalls ? 'Jeder auf seiner Bahn' : 'Klau den anderen die Hühner', '#ffcf33', () => {
    const c = X(3); for (const [i, x, y, z, s] of [['large', -1.7, .75, 9, 1.4], ['small', 1.7, .8, 9, .9], ['friendly', 0, 1.9, 13, 1.1], ['medium', 2, 1.85, 13, 1.1], ['large', -2, 1.85, 13, 1.4], ['large', 1.9, 2.95, 17, 1.4], ['medium', -1.9, 2.95, 17, 1]]) b.obj('Foto', { prop: b.assets[LOOK[i]], pos: [c + x, y, z], rot: [0, 180 + x * 8, 0], scale: s, mat });
    if (!cfg.laneWalls) for (const [i, x, y, z, s] of [['large', 4.3, .75, 9, 1.4], ['medium', 6, 1.85, 13, 1.1], ['large', 8, 2.95, 17, 1.4], ['small', -4.3, .8, 9, .9]]) b.obj('Foto', { prop: b.assets[LOOK[i]], pos: [c + x, y, z], rot: [0, 190, 0], scale: s, mat });
  });
  const val = await b.finish(); console.log(`Waffe ${bal.capacity.toFixed(2)}/s, treffbare Ziele ${bal.good.toFixed(2)}/s, unten ${bal.interval.min}-${bal.interval.max} s`); console.log(cfg.modName, 'gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(val).slice(0, 700));
}
try { for (const v of which) await build(v); } catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
