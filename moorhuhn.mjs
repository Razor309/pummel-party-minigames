// Baut MCP_Moorhuhn_A und MCP_Moorhuhn_B aus moorhuhn.params.json: node moorhuhn.mjs [A|B|A B]
import fs from 'node:fs'; import { connect } from './lib/pmcp.mjs'; import { Builder, PROPS } from './lib/build.mjs'; import { ROWS, PLACES, KILL_DELAY, shots, counts, plans } from './lib/moorhuhn-balance.mjs';
const P = JSON.parse(fs.readFileSync(new URL('./moorhuhn.params.json', import.meta.url))); const which = process.argv.slice(2).length ? process.argv.slice(2) : ['B', 'A'];
const LOOK = { large: 'huhn_braun', medium: 'huhn_weiss', small: 'kueken', friendly: 'ferkel' }; const W = 6, N = P.round.lanes;
const m = await connect();
async function build(v) {
  const cfg = P.variants[v], { weapon, spawning } = P, X = i => (i - (N - 1) / 2) * W, t0 = Date.now(), b = await new Builder(m).open(cfg.modName);
  await b.import('palette', ...Object.values(LOOK), 'theke', 'terrasse', 'bretterwand', 'gackern', 'piep', 'quiek', 'plopp');
  const mat = await b.material('palette', { _MainTex: b.assets.palette, _Glossiness: 0.1, _Metallic: 0 });
  const A = {}; for (const [k, n, g] of [['gun', 'Rifle DoubleBarrel 01'], ['hay', 'Hay Bale Square 02'], ['hayR', 'Hay Bale Round 02'], ['barrel', 'Barrel 01', '1b2d'], ['cart', 'CartHay 01'], ['coop', 'Chicken Coop 01'], ['scare', 'Scarecrow 01'], ['pump', 'Pumpkin 01 L'], ['fence', 'Fence 03', '6924'], ['tree', 'Tree 01', '0ba3'], ['tree2', 'Tree 01', '0ef4'], ['hill', 'MountainGrass 01'], ['hill2', 'MountainGrass 02'], ['sun', 'Sunflower 01', '6d55']]) A[k] = await b.find(n, g);
  const reload = await b.find('Shotgun Reload', '', 'AudioClip');
  // Punkteschilder, die nach einem Treffer aufsteigen
  const text = {}; for (const t of P.targets) text[t.id] = await b.prefab('Punkte_' + t.id, 'empty', async root => {
    const g = b.obj('Text', { kind: 'text', parent: root }); b.set(g, 'ModText', { Text: (t.points > 0 ? '+' : '') + t.points, FontSize: t.points >= 50 ? 20 : 14, Color: t.points < 0 ? { r: 1, g: .25, b: .2, a: 1 } : t.points >= 50 ? { r: 1, g: .8, b: .1, a: 1 } : { r: 1, g: 1, b: 1, a: 1 }, OutlineThickness: 0.3 });
    b.logic(root, 'Start', [['PlayTweenAnimation', { m_tweenType: 'LocalPosition', m_easeType: 'easeOutQuad', m_time: 0.7, m_startValueType: 'Current', m_endValueType: 'Specific', m_endValue: { x: 0, y: 1.5, z: 0 } }, 'Advanced', [g]], ['Wait', { m_seconds: 0.8 }], ['Kill', null, 'Receiver']]);
  });
  // Ziele: Wurzel steuert Auf/Ab, Kinder tragen Modell und Treffer. In A steckt je Bahn ein Huhn im selben Prefab, so sehen alle zur selben Zeit genau dasselbe
  const lanesX = cfg.sameForAll ? Array.from({ length: N }, (_, i) => X(i)) : [0]; const S = spawning;
  const pf = {}; for (const t of P.targets) pf[t.id] = await b.prefab('Ziel_' + t.id, 'empty', async root => {
    const down = -(1.95 * t.scale + 0.9), at = lanesX.map(x => b.obj('Bahn', { parent: root, pos: [x, 0, 0] })), hens = at.map(a => b.obj(t.id, { prop: b.assets[LOOK[t.id]], parent: a, pos: [0, down, 0], rot: [0, 180, 0], scale: t.scale, mat }));
    const move = (y, s, e) => ['PlayTweenAnimation', { m_tweenType: 'LocalPosition', m_easeType: e, m_time: s, m_startValueType: 'Current', m_endValueType: 'Specific', m_endValue: { x: 0, y, z: 0 } }, 'Advanced', hens];
    for (const a of at) b.logic(a, 'Start', [['PlaySound', { m_clip: b.assets[t.id === 'small' ? 'piep' : 'plopp'], m_volume: t.id === 'small' ? 0.5 : 0.25 }, 'Receiver']]); // je Bahn, der Ton ist räumlich
    b.logic(root, 'Start', [move(0, S.riseSeconds, 'easeOutBack'), ['Wait', { m_seconds: S.riseSeconds + t.upSeconds }], move(down, S.sinkSeconds, 'easeInQuad'), ['Wait', { m_seconds: S.sinkSeconds + KILL_DELAY }], ['Kill', null, 'Receiver']]);
    // Change Score muss die erste Aktion sein, sonst zählt der letzte Schuss des Magazins nicht. Der Treffer blendet nur dieses eine Huhn aus, die Wurzel läuft weiter
    for (const g of hens) b.logic(g, 'WeaponHit', [['ChangeScore', { m_operation: 'Add', m_value: t.points }, 'Source'], ['PlaySound', { m_clip: b.assets[t.id === 'friendly' ? 'quiek' : 'gackern'], m_volume: 0.8 }, 'Receiver'], ['SpawnEffect', { m_effectType: t.id === 'friendly' ? 'Blood' : t.points >= 50 ? 'Sparkles' : 'Confetti' }, 'Receiver'], ['SpawnPrefab', { m_prefabs: [text[t.id]], m_targetPositionOffset: { x: 0, y: 1.2 * t.scale, z: 0 }, m_targetRotationOffset: { x: 0, y: 180, z: 0 } }, 'Receiver'], ['SetActive', { m_newState: 'Disabled' }, 'Advanced', [g]]], { m_hitType: 'Projectile' });
  });
  // Zeitpläne: je Prefab eine ganze Runde. Das Spiel wählt zufällig einen, in A einen für alle, in B je Bahn mit Spieler einen eigenen
  const all = plans(P, v), pp = []; for (const [k, p] of all.entries()) pp.push(await b.prefab('Plan_' + (k + 1), 'empty', async root => {
    let t = 0; b.logic(root, 'Start', p.flatMap(e => { const w = +(e.t - t).toFixed(3), q = PLACES[e.place]; t = e.t; return [...(w > 0 ? [['Wait', { m_seconds: w }]] : []), ['SpawnPrefab', { m_prefabs: [pf[e.id]], m_targetPositionOffset: { x: q.x, y: q.y + .75, z: q.z } }, 'Receiver']]; }));
  }));
  const starter = (g, at) => { b.comp(g, 'ModSpawner', { Prefabs: pp, Type: 'SpawnOnDestruction', LocationType: 'OnTargets' }); b.set(g, 'ModSpawner', { SpawnPoints: [at], SpawnCount: 1 }); }; // startet erst, wenn die Runde läuft
  const laneStart = cfg.sameForAll ? null : await b.prefab('Bahnstart', 'empty', async root => starter(root, b.obj('Ort', { parent: root })));
  const model = await b.prefab('Flinte_Modell', 'empty', async root => { b.obj('Flinte', { prop: A.gun, parent: root, col: 'None' }); });
  const gun = await b.prefab('Flinte', 'item', async (root, guid) => {
    b.set(root, 'ModItem', { ItemType: 'Weapon', WeaponType: 'Gun' }); b.set(root, 'ModItem', { Cooldown: weapon.cooldownSeconds, HasLimitedUses: true, CanBeDropped: true, UniquePickup: true, ItemPrefab: model }); b.set(root, 'ModItem', { DropAfterUses: weapon.shotsPerMagazine, DisappearWhenDropped: true });
    const at = { guid: root, component: 'ModItem', trigger: 'OnDropTrigger' }; b.act(at, 'PlaySound', { m_clip: reload, m_volume: 0.6 }, 'Source'); b.act(at, 'Wait', { m_seconds: weapon.reloadSeconds }); b.act(at, 'GiveMinigameItem', { m_item: guid }, 'Source');
  });
  // Landschaft
  b.obj('Wiese', { prop: PROPS.cube, pos: [0, -.55, 6], scale: [90, 1, 44], tint: '#6aa84f' }); b.obj('Weg', { prop: PROPS.cube, pos: [0, -.53, .2], scale: [W * N + 4, 1, 3.4], tint: '#b98a55' });
  for (const r of ROWS.slice(1)) b.obj('Terrasse', { prop: b.assets.terrasse, pos: [0, r.y, r.z - 1.7], mat }); b.obj('Hinterland', { prop: PROPS.cube, pos: [0, ROWS[2].y - .6, 40], scale: [120, 1, 42], tint: '#5c9646' });
  const cover = [A.hay, A.hayR, A.barrel]; if (cfg.sameForAll) starter(b.obj('Spielplan'), b.obj('Ort'));
  for (let i = 0; i < N; i++) {
    PLACES.forEach((q, k) => { const c = cover[k % 3]; b.obj('Deckung', { prop: c, pos: [X(i) + q.x, q.y, q.z - .85], rot: [0, c === A.hay ? 0 : 40 * k, 0], scale: c === A.barrel ? .9 : 1.05 }); });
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
  b.player('onFirstSpawnTrigger', [['GiveMinigameItem', { m_item: gun }, 'Receiver'], ...(laneStart ? [['SpawnPrefab', { m_prefabs: [laneStart] }, 'Receiver']] : [])]);
  b.settings('minigameSettings', { NumberOfRounds: P.round.rounds, EndConditions: 'Timer', PlacementCondition: 'MostPoints', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: P.round.durationSeconds });
  b.settings('playerSettings', { ChosenPlayerType: 'ThirdPerson', movementSpeed: 0, canJump: false, canPunch: false, useHealth: true }); b.settings('playerSettings', { health: 1000, showHealthBar: false });
  b.settings('lighting', { preset: 'Day' }); b.settings('music', { Music: await b.find('Shiny Tech', '', 'AudioClip'), MusicVolume: 0.2, Ambience: await b.find('Farm Ambience', '', 'AudioClip'), AmbienceVolume: 0.5 });
  const by = Object.fromEntries(P.targets.map(t => [t.id, t.points]));
  b.settings('details', { description: `${cfg.laneWalls ? 'Schieße auf die Hühner, um Punkte zu sammeln. Es sind mehr, als du treffen kannst, also ziele auf die wertvollen!' : 'Schieße auf die Hühner, um Punkte zu sammeln. Es sind weniger Hühner als Schüsse, also schnapp sie den anderen Spielern weg!'} Braune bringen ${by.large} Punkte, weiße ${by.medium} und Küken ${by.small}. Sei vorsichtig – ein Ferkel kostet dich ${-by.friendly} Punkte! Nach ${weapon.shotsPerMagazine} Schüssen lädst du ${weapon.reloadSeconds} Sekunden lang nach. Wer am Ende die meisten Punkte hat, gewinnt.` });
  await b.preview('vorschau_' + cfg.modName.slice(4).toLowerCase(), [[X(3) - 1, 2.6, 3.2], [X(3) + 1.5, 2.1, 13]], 'MOORHUHNSCHIESSEN', cfg.laneWalls ? 'Jeder auf seiner Bahn' : 'Klau den anderen die Hühner', '#ffcf33', () => {
    const c = X(3); for (const [i, x, y, z, s] of [['large', -1.7, .75, 9, 1.4], ['small', 1.7, .8, 9, .9], ['friendly', 0, 1.9, 13, 1.1], ['medium', 2, 1.85, 13, 1.1], ['large', -2, 1.85, 13, 1.4], ['large', 1.9, 2.95, 17, 1.4], ['medium', -1.9, 2.95, 17, 1]]) b.obj('Foto', { prop: b.assets[LOOK[i]], pos: [c + x, y, z], rot: [0, 180 + x * 8, 0], scale: s, mat });
    if (!cfg.laneWalls) for (const [i, x, y, z, s] of [['large', 4.3, .75, 9, 1.4], ['medium', 6, 1.85, 13, 1.1], ['large', 8, 2.95, 17, 1.4], ['small', -4.3, .8, 9, .9]]) b.obj('Foto', { prop: b.assets[LOOK[i]], pos: [c + x, y, z], rot: [0, 190, 0], scale: s, mat });
  });
  const val = await b.finish(); console.log(`${shots(P)} Schüsse je Runde, Ziele je Bahn ${JSON.stringify(counts(P, cfg))}, ${all.length} Zeitpläne`); console.log(cfg.modName, 'gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(val).slice(0, 700));
}
try { for (const v of which) await build(v); } catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
