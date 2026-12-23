// Baut MCP_Slap_City aus slapcity.params.json. node slapcity.mjs [test]  -> "test": TopDown statt TwinStick, damit Tastatur und Bots die Mechanik prüfen können
import fs from 'node:fs'; import { connect } from './lib/pmcp.mjs'; import { Builder, PROPS, rgb } from './lib/build.mjs';
const P = JSON.parse(fs.readFileSync(new URL('./slapcity.params.json', import.meta.url))); const test = process.argv.includes('test'); if (process.argv.includes('kurz')) { P.round.suddenDeathSeconds = 6; P.suddenDeath.seconds = 7; P.round.durationSeconds = 18; } const m = await connect(); const t0 = Date.now();
const vel = (op, dir, speed, space = 'World', local = 'Receiver', custom) => ({ m_operation: op, m_space: space, m_localTarget: local, m_velocityDir: dir, m_speed: speed, ...(custom ? { m_customDir: custom } : {}) });
try {
  const b = await new Builder(m).open(P.modName); await b.import('palette', 'dach', 'markise_1', 'markise_2', 'hochhaus_1', 'hochhaus_2', 'hochhaus_3', 'hochhaus_4', 'handschuh', 'klatsch', 'wumms', 'wusch', 'huetchen_1', 'huetchen_2', 'huetchen_3', 'rucksack');
  const mat = await b.material('palette', { _MainTex: b.assets.palette, _Glossiness: 0.15, _Metallic: 0 });
  const item = (root, v, more) => { b.set(root, 'ModItem', v); if (more) b.set(root, 'ModItem', more); };
  // Schadensstufen: der Hut wird beim Treffer abgeworfen, multipliziert dabei den Rückstoß und reicht den nächsten Hut
  const looks = []; for (const i of [0, 1, 2]) looks[i] = await b.prefab('Hut_Modell_' + (i + 1), 'empty', async r => { b.obj('Hut', { prop: b.assets['huetchen_' + (i + 1)], parent: r, col: 'None', mat }); });
  // Abgewiesene Items (Platz schon belegt) bleiben in der Welt liegen: deshalb ist ihre Bodenform leer und unsichtbar
  const nothing = await b.prefab('Nichts', 'empty', async () => {});
  const chain = P.damageSteps.flatMap((f, i) => Array(i === P.damageSteps.length - 1 ? 1 : P.hitsPerStep).fill([f, Math.min(i, 2)])); let next = null;
  const hat = (name, i, nx, unique) => b.prefab(name, 'item', async (r, self) => {
    const [f, look] = chain[i]; item(r, { ItemType: 'Worn' }); item(r, { ItemPrefab: looks[look], ItemSlot: 'Head', CanBeDropped: true, UniquePickup: unique, DropOnDeath: false, UniqueDropPrefab: true, ItemBeaconColor: 'Custom' }, { DisappearWhenDropped: true, DroppedItemPrefab: nothing, CustomItemBeaconColor: { r: 0, g: 0, b: 0, a: 0 } }); item(r, { CanBeDropped: false });
    const at = { guid: r, component: 'ModItem', trigger: 'OnDropTrigger' };
    if (f !== 1) b.act(at, 'ChangeVelocity', vel('Multiply', 'Custom', f, 'World', 'Source', { x: 1, y: 1, z: 1 }), 'Source'); b.act(at, 'GiveMinigameItem', { m_item: nx || self }, 'Source');
  });
  for (let i = chain.length - 1; i >= 1; i--) next = await hat(`Stufe_${i + 1}`, i, next, true);
  const firstHat = await hat('Stufe_1', 0, next, false); // verdrängt zum Rundenstart den Hut der Vorrunde
  // Starker Schlag: Trefferzone, die der Handschuh vor dem Spieler erzeugt
  const mkZone = (name, size, first) => b.prefab(name, 'trigger', async r => {
    b.set(r, 'ModTrigger', { Size: size, TriggerOnEnter: true }); const at = { guid: r, component: 'ModTrigger', trigger: 'OnEnterActions' };
    for (const v of first) b.act(at, 'ChangeVelocity', v, 'Source'); b.act(at, 'DropMinigameItem', { m_itemSlot: 'Head' }, 'Source'); b.act(at, 'PlaySound', { m_clip: b.assets.wumms, m_volume: 1 }, 'Source'); b.act(at, 'SpawnEffect', { m_effectType: 'Sparkles' }, 'Source');
    b.logic(r, 'Start', [['Wait', { m_seconds: 0.15 }], ['Kill', null, 'Receiver']]);
  });
  // vorn: zur Seite; über dem Kopf: nach oben; unter den Füßen: nach unten. Keine Zone berührt den Schlagenden selbst.
  const zones = [[await mkZone('Schlag_vorn', { x: 2, y: 2.2, z: 2 }, [vel('Set', 'Forward', P.strong.side, 'Local', 'Receiver'), vel('Add', 'Up', P.strong.up)]), { x: 0, y: 0, z: 1.65 }], [await mkZone('Schlag_oben', { x: 2.4, y: 1.5, z: 2.4 }, [vel('Set', 'Up', P.spike.upperCut)]), { x: 0, y: 1.8, z: 0 }], [await mkZone('Schlag_unten', { x: 2, y: 1.3, z: 2 }, [vel('Set', 'Down', P.spike.down)]), { x: 0, y: -1.7, z: 0 }]];
  const gloveLook = await b.prefab('Handschuh_Modell', 'empty', async r => { b.obj('Handschuh', { prop: b.assets.handschuh, parent: r, col: 'None', mat }); });
  const glove = await b.prefab('Handschuh', 'item', async r => {
    item(r, { ItemType: 'Carried' }); item(r, { ItemPrefab: gloveLook, Cooldown: P.strong.cooldown, HasLimitedUses: !process.argv.includes('dauer'), CanBeDropped: true, UniquePickup: false }); item(r, { ...(process.argv.includes('dauer') ? {} : { DropAfterUses: 1 }), DisappearWhenDropped: true }); item(r, { CanBeDropped: false });
    const at = { guid: r, component: 'ModItem', trigger: 'OnUseTrigger' }; for (const [z, o] of zones) b.act(at, 'SpawnPrefab', { m_prefabs: [z], m_targetPositionOffset: o }, 'Source'); b.act(at, 'PlaySound', { m_clip: b.assets.wusch, m_volume: 0.9 }, 'Source');
  });
  // Air Dodge auf „Item fallen lassen“
  const packLook = await b.prefab('Rucksack_Modell', 'empty', async r => { b.obj('Rucksack', { prop: b.assets.rucksack, parent: r, col: 'None', mat }); });
  const dash = await b.prefab('Dash', 'item', async (r, self) => {
    item(r, { ItemType: 'Worn' }); item(r, { ItemPrefab: packLook, ItemSlot: 'Back', CanBeDropped: true, UniquePickup: true, DropOnDeath: false, UniqueDropPrefab: true, ItemBeaconColor: 'Custom' }, { DisappearWhenDropped: true, DroppedItemPrefab: nothing, CustomItemBeaconColor: { r: 0, g: 0, b: 0, a: 0 } });
    const at = { guid: r, component: 'ModItem', trigger: 'OnDropTrigger' }; b.act(at, 'ChangeVelocity', vel('Set', 'Forward', P.dash.speed, 'Local', 'Source'), 'Source'); b.act(at, 'ChangeVelocity', vel('Add', 'Up', P.dash.up), 'Source'); b.act(at, 'PlaySound', { m_clip: b.assets.wusch, m_volume: 0.7 }, 'Source'); b.act(at, 'Wait', { m_seconds: P.dash.cooldown }); b.act(at, 'GiveMinigameItem', { m_item: self }, 'Source');
  });
  // Bühne
  const plat = (n, x, y, w, h, look) => { b.obj(n, { prop: b.assets[look], pos: [x, y, 0], mat, col: 'None' }); const c = b.obj(n + ' Boden', { pos: [x, y - h / 2, 0] }); b.comp(c, 'ModBoxCollider', { size: { x: w, y: h, z: 2 } }); };
  plat('Dach', 0, 0, 16, 6, 'dach'); plat('Markise L', -6.2, 3.2, 3.6, .3, 'markise_1'); plat('Markise R', 6.2, 3.2, 3.6, .3, 'markise_1'); plat('Markise M', 0, 5.6, 4.2, .3, 'markise_2');
  for (const [n, z] of [['Wand hinten', 1.5], ['Wand vorn', -1.5]]) { const w = b.obj(n, { pos: [0, 10, z] }); b.comp(w, 'ModBoxCollider', { size: { x: 80, y: 80, z: 2 } }); }
  b.zone('Dash-Ausgabe', { pos: [0, 1.5, 0], size: [60, 6, 4] }, { Enter: [['GiveMinigameItem', { m_item: dash }, 'Source']] }, { OneUsePerPlayer: true });
  const kill = (n, x, y, w, h) => b.zone(n, { pos: [x, y, 0], size: [w, h, 6] }, { Enter: [['SpawnEffect', { m_effectType: 'Explosion' }, 'Source'], ['PlaySound', { m_clip: b.assets.wumms, m_volume: 1 }, 'Source'], ['Kill', null, 'Source']] });
  kill('Aus unten', 0, -9, 80, 4); kill('Aus links', -21, 8, 4, 50); kill('Aus rechts', 21, 8, 4, 50); kill('Aus oben', 0, 24, 80, 4);
  const X = [-6, process.argv.includes('insel') ? 14.5 : process.argv.includes('nah') ? -4.3 : 6, -2, 2, -4, 4, -7.2, 7.2]; b.spawns(X.map(x => ({ pos: [x, .05, 0], rot: [0, x < 0 ? 90 : -90, 0] })));
  // Sudden Death: Todeswände rücken von beiden Seiten herein. Steckt komplett in einem Prefab, das jede Runde neu entsteht und am Rundenende verschwindet
  const glow = await b.material('todeswand', { _Color: { r: 1, g: .1, b: .25, a: .55 }, _Mode: 'Transparent', Emission: true, _EmissionColor: { r: 1.6, g: .1, b: .3 }, _Glossiness: 0 });
  const doom = await b.prefab('Sudden_Death', 'empty', async r => {
    const mv = []; for (const s of [-1, 1]) { const w = b.obj('Wand', { parent: r, pos: [s * 26, 6, 0] }); b.obj('Schein', { prop: PROPS.cube, parent: w, scale: [.5, 40, 3], mat: glow, col: 'None', shadow: 'Off' });
      b.zone('Tod', { parent: w, pos: [s * 4, 0, 0], size: [8.5, 44, 6] }, { Enter: [['SpawnEffect', { m_effectType: 'Explosion' }, 'Source'], ['PlaySound', { m_clip: b.assets.wumms, m_volume: 1 }, 'Source'], ['Kill', null, 'Source']] }); mv.push([w, s]); }
    b.logic(r, 'Timer', [['ShowMessage', { m_messageTarget: 'Everyone', m_message: 'SUDDEN DEATH!', m_duration: 2 }], ...mv.map(([w, s]) => ['PlayTweenAnimation', { m_tweenType: 'LocalPosition', m_easeType: 'linear', m_time: P.suddenDeath.seconds, m_startValueType: 'Specific', m_startValue: { x: s * 19, y: 6, z: 0 }, m_endValueType: 'Specific', m_endValue: { x: s * P.suddenDeath.wallsTo, y: 6, z: 0 } }, 'Advanced', [w]])], { m_interval: P.round.suddenDeathSeconds });
    b.logic(r, 'RoundEnd', [['Kill', null, 'Receiver']], null, 1);
  });
  const ctl = b.obj('Rundenlogik', {}); b.logic(ctl, 'RoundStart', [['SpawnPrefab', { m_prefabs: [doom], m_spawnAtPosition: true }]]);
  // Stadtkulisse
  for (let i = 0; i < 15; i++) b.obj('Haus', { prop: b.assets['hochhaus_' + (i * 7 % 4 + 1)], pos: [-49 + i * 7, -17 + (i * 5 % 4) * 2, 18 + (i % 3) * 7], rot: [0, (i % 5 - 2) * 5, 0], mat, col: 'None' });
  for (let i = 0; i < 11; i++) b.obj('Haus fern', { prop: b.assets['hochhaus_' + (i * 3 % 4 + 1)], pos: [-70 + i * 14, -14, 48 + (i % 2) * 8], scale: 1.3, mat, col: 'None' });
  const D = async (n, g, pos, rot, scale) => b.obj(n, { prop: await b.find(n, g), pos, rot, scale, col: 'None' });
  await D('Water Tower 01', '0d87', [-11, -1, 9], [0, 20, 0], 1); await D('Sign Neon 03', '', [11.5, 1.5, 9], [0, 180, 0], 1.6); await D('Sign Neon 07', '', [-14, 7, 13], [0, 180, 0], 1.6); await D('Roof Satellite Dish 01', '', [15, 8, 13], [0, 200, 0], 2); await D('Roof Aircon 01', '', [4, -3, 4], [0, 180, 0], 1);
  b.obj('Tafel', { prop: PROPS.cube, pos: [0, 11.6, 14], scale: [15, 4.4, .4], tint: '#1b1530' }); b.obj('Tafelrahmen', { prop: PROPS.cube, pos: [0, 11.6, 14.2], scale: [15.8, 5.2, .4], tint: '#ff3d81' }); for (const x of [-5, 5]) b.obj('Pfosten', { prop: PROPS.cube, pos: [x, 0, 14.3], scale: [.5, 20, .3], tint: '#444a5a' });
  const tx = b.obj('Schriftzug', { kind: 'text', pos: [0, 11.6, 13.7] }); b.set(tx, 'ModText', { Text: 'SLAP PARTY', FontSize: 24, Size: { x: 15, y: 5 }, Color: rgb('#ffd23f'), OutlineThickness: .25 });
  for (const x of [-7, 7]) { const l = b.obj('Scheinwerfer', { kind: 'pointLight', pos: [x, 7, -7] }); b.set(l, 'ModLight', { range: 22, intensity: 1.1, color: rgb('#ffe6c4') }); }
  b.obj('Strasse', { prop: PROPS.cube, pos: [0, -19, 40], scale: [240, 1, 110], tint: '#2a2438', col: 'None' });
  if (process.argv.includes('insel')) { b.obj('Testinsel', { prop: PROPS.cube, pos: [14.5, -.5, 0], scale: [3, 1, 1.6] }); }
  b.player('weaponHitTrigger', [['ChangeVelocity', vel('Set', 'Forward', P.slap.side, 'Local', 'Source'), 'Receiver'], ['ChangeVelocity', vel('Add', 'Up', P.slap.up), 'Receiver'], ['DropMinigameItem', { m_itemSlot: 'Head' }, 'Receiver'], ['PlaySound', { m_clip: b.assets.klatsch, m_volume: 1 }, 'Receiver'], ['GiveMinigameItem', { m_item: glove }, 'Source']], { m_hitType: 'Melee' });
  b.player('onFirstSpawnTrigger', [['DropMinigameItem', { m_itemSlot: 'RightHand' }, 'Receiver'], ['GiveMinigameItem', { m_item: firstHat }, 'Receiver'], ...(test ? [['GiveMinigameItem', { m_item: glove }, 'Receiver']] : [])]);
  b.settings('minigameSettings', { NumberOfRounds: P.round.rounds, EndConditions: 'Timer, RemainingPlayersAlive', PlacementCondition: 'LastManStanding', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: P.round.durationSeconds, MinPlayersAlive: 1 });
  b.settings('playerSettings', { ChosenPlayerType: test ? 'TopDown' : 'TwinStick', movementSpeed: P.player.speed, movementAcceleration: P.player.acceleration, midAirMovementAcceleration: P.player.airAcceleration, playerGravity: P.player.gravity, canJump: true, canPunch: true, respawnEnabled: false, useHealth: false });
  b.settings('playerSettings', { jumpSpeed: P.player.jumpSpeed, jumpCount: P.player.jumps, topDownCameraMode: 'Static', topDownCameraDistance: P.camera.distance, topDownCameraViewAngle: 0, topDownCameraPositionOffset: { x: 0, y: P.camera.height, z: 0 }, punchRechargeSpeed: P.slap.cooldown, punchDamage: 0, punchStunsTarget: false });
  b.settings('lighting', { preset: 'Evening' }); b.settings('music', { Music: await b.find('Rock Music', '', 'AudioClip'), MusicVolume: 0.3 });
  b.settings('details', { description: `Slap Party: Ohrfeig alle vom Dach! NUR MIT CONTROLLER.\nLinker Stick laufen, rechter Stick zielen, springen bis zu ${P.player.jumps}x.\nJede Ohrfeige, die sitzt, bringt dir den roten Boxhandschuh: Der nächste Schlag fegt den Gegner weg - nach vorn, über dir nach oben, unter dir nach unten.\nItem fallen lassen = Dash (alle ${P.dash.cooldown} s). Je röter dein Hut, desto weiter fliegst du. Letzter auf dem Dach gewinnt die Runde.` });
  await b.preview('vorschau_slap_city', [[0, 3.6, -13], [0, 4.6, 6]], 'SLAP PARTY', 'Nur mit Controller - ohrfeig alle vom Dach', '#ff5a8a', () => {
    for (const [x, y, z, s, r, h] of [[-4.6, 2.2, -3, 3.2, 90, 0], [4.8, 3.6, -2, 2.6, -90, 20], [.6, 6.6, 0, 1.6, 90, -35]]) b.obj('Foto', { prop: b.assets.handschuh, pos: [x, y, z], rot: [h, r, 0], scale: s, mat, col: 'None' });
    for (const [i, x, y, z, s] of [[1, -1.6, 3.4, -3, 2], [2, 1.5, 1.6, -3, 2], [3, 3, 6.6, -1, 2]]) b.obj('Foto', { prop: b.assets['huetchen_' + i], pos: [x, y, z], rot: [0, 0, x * 14], scale: s, mat, col: 'None' });
  });
  const v = await b.finish(); console.log('gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 600));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
