// Baut MCP_Yeti_Weitschlag und MCP_Yeti_OrcaSlap aus yeti.params.json. node yeti.mjs [weit|orca] [bild]
// Flugrichtung +X, Bahnen nebeneinander in Z, Kamera schaut von der Seite (+Z)
import fs from 'node:fs'; import { connect } from './lib/pmcp.mjs'; import { Builder, PROPS, rnd, rgb } from './lib/build.mjs';
const P = JSON.parse(fs.readFileSync(new URL('./yeti.params.json', import.meta.url))); const m = await connect(); const ids = ['weit', 'orca'].filter(k => process.argv.includes(k)); const S = P.start, H = S.height;
const vel = (op, dir, speed, c) => ({ m_operation: op, m_space: 'World', m_localTarget: 'Receiver', m_velocityDir: dir, m_speed: speed, ...(c ? { m_customDir: { x: c[0], y: c[1], z: c[2] } } : {}) });
const tween = (type, ease, time, from, to) => ({ m_tweenType: type, m_easeType: ease, m_time: time, m_startValueType: from ? 'Specific' : 'Current', ...(from ? { m_startValue: { x: from[0], y: from[1], z: from[2] } } : {}), m_endValueType: 'Specific', m_endValue: { x: to[0], y: to[1], z: to[2] } });
async function build(id) {
  const C = P.variants[id], T = C.target, t0 = Date.now(); const b = await new Builder(m).open(C.modName); const laneZ = i => (i - (P.lanes.count - 1) / 2) * P.lanes.width;
  await b.import('palette', 'pinguin', 'pinguin_flug', 'yeti', 'keule', 'klippe', 'falltuer', 'wolke', 'schlag_keule', 'boing', 'platsch', 'fanfare', 'plopp', ...(T ? ['zielwand', 'orca'] : []));
  const mat = await b.material('palette', { _MainTex: b.assets.palette, _Glossiness: 0.15, _Metallic: 0 }); const ice = await b.material('eis', { _Color: { r: .72, g: .9, b: 1, a: 1 }, _Glossiness: 0.75, _Metallic: 0 });
  // SetPlayerVisual übernimmt die Größe des Kollisionskörpers aus den Collidern des Prefabs: ohne Collider wäre er null groß.
  // Dieser Collider löst Zonen zusätzlich aus (doppelte Treffer). Deshalb nur eine dünne Scheibe ganz oben: Größe zählt ab Fußpunkt, berührt aber die flache Abprallzone nie
  const look = (n, asset, pos, scale) => b.prefab(n, 'empty', async r => { b.obj('Modell', { prop: b.assets[asset], parent: r, col: 'None', mat, pos, scale }); const k = b.obj('Koerper', { parent: r, pos: [0, 1.45, 0] }); b.comp(k, 'ModBoxCollider', { size: { x: .8, y: .1, z: .8 } }); });
  const penguin = await look('Pinguin', 'pinguin', [0, 0, 0]); const flying = await look('Pinguin_Flug', 'pinguin_flug', [0, T ? -.22 : -.24, 0], T ? 1.6 : 1);
  const HALF = .75; // halbe Höhe des Kollisionskörpers
  const nothing = await b.prefab('Nichts', 'empty', async () => {});
  // Keulenschwung: erscheint beim Knopfdruck am Pinguin, schwingt durch und verschwindet
  const swing = await b.prefab('Keulenschwung', 'empty', async r => { const k = b.obj('Keule', { prop: b.assets.keule, parent: r, col: 'None', mat, pos: [-1.6, -2.4, 0], rot: [0, 0, 80], scale: 1.15 });
    b.logic(r, 'Start', [['PlayTweenAnimation', tween('LocalRotation', 'easeOutCubic', .22, [0, 0, 80], [0, 0, -75]), 'Advanced', [k]], ['Wait', { m_seconds: .45 }], ['Kill', null, 'Receiver']]); });
  const slap = await b.prefab('Schlag', 'item', async r => {
    b.set(r, 'ModItem', { ItemType: 'Carried' }); b.set(r, 'ModItem', { ItemPrefab: nothing, Cooldown: .5, HasLimitedUses: true, CanBeDropped: true, UniquePickup: false, DropOnDeath: false, UniqueDropPrefab: true }); b.set(r, 'ModItem', { DropAfterUses: 1, DisappearWhenDropped: true, DroppedItemPrefab: nothing }); b.set(r, 'ModItem', { CanBeDropped: false });
    const at = { guid: r, component: 'ModItem', trigger: 'OnUseTrigger' };
    b.act(at, 'ChangeVelocity', vel('Multiply', 'Custom', 1, [1, -C.slap.factor, 1]), 'Source'); b.act(at, 'ChangeVelocity', vel('Add', 'Custom', C.slap.push, [1, 0, 0]), 'Source');
    b.act(at, 'SetPlayerVisual', { m_prefab: flying, m_recolorPrefabUsingPlayerColor: false }, 'Source'); b.act(at, 'PlaySound', { m_clip: b.assets.schlag_keule, m_volume: 1 }, 'Source'); b.act(at, 'SpawnPrefab', { m_prefabs: [swing] }, 'Source'); b.act(at, 'SpawnEffect', { m_effectType: 'Sparkles' }, 'Source');
  });
  // Start: Klippe, Falltür je Bahn, Yetis
  b.obj('Klippe', { prop: b.assets.klippe, pos: [0, H, 0], mat, col: 'None' }); const cl = b.obj('Klippe Boden', { pos: [-8.2, H / 2, 0] }); b.comp(cl, 'ModBoxCollider', { size: { x: 14, y: H, z: 32 } });
  const doors = b.obj('Falltueren', {}); for (let i = 0; i < P.lanes.count; i++) b.obj('Falltuer', { prop: b.assets.falltuer, parent: doors, pos: [0, H, laneZ(i)], mat, col: 'None' });
  const db = b.obj('Falltuer Boden', { parent: doors, pos: [0, H - .5, 0] }); b.comp(db, 'ModBoxCollider', { size: { x: 2.4, y: 1, z: 32 } });
  for (let i = 0; i < P.lanes.count; i += 2) b.obj('Yeti', { prop: b.assets.yeti, pos: [2.4, 0, laneZ(i) + P.lanes.width / 2], rot: [0, -115, 0], mat, col: 'None', scale: 1.05 });
  const ctl = b.obj('Rundenlogik', {});
  b.logic(ctl, 'RoundStart', [['Wait', { m_seconds: rnd(S.waitMin, S.waitMax) }], ['PlaySound', { m_clip: b.assets.plopp, m_volume: 1 }], ['SetActive', { m_newState: 'Disabled' }, 'Advanced', [doors]]]);
  b.logic(ctl, 'RoundEnd', [['Wait', { m_seconds: .5 }], ['SetActive', { m_newState: 'Enabled' }, 'Advanced', [doors]]], null, 1);
  // Eis und Abprallzone
  const len = T ? 90 : C.lengthMeters + 30; const g = b.obj('Eis', { prop: PROPS.cube, pos: [len / 2 - 15, -.5, 0], scale: [len + 30, 1, 60], mat: ice, col: 'None' }); const gb = b.obj('Eis Boden', { pos: [len / 2 - 15, -1, 0] }); b.comp(gb, 'ModBoxCollider', { size: { x: len + 30, y: 2, z: 60 } });
  // Abprallen in zwei Stufen: Bei 45 m/s fällt der Pinguin fast 1 m je Physikschritt. Die hohe Zone bremst, die flache kehrt um; zusammen ergibt das den Abprallfaktor
  const flip = .8, brake = C.bounce / flip, iceZone = (n, h, f, fx) => b.zone(n, { pos: [C.noBounceUntil + len / 2, h / 2, 0], size: [len, h, 60] }, { Enter: [['ChangeVelocity', vel('Multiply', 'Custom', 1, [1, f, 1]), 'Source'], ...fx] });
  iceZone('Abprall bremsen', 5, Math.sqrt(brake), []) /* löst doppelt aus */; iceZone('Abprall', 1.3, -flip, [['PlaySound', { m_clip: b.assets.boing, m_volume: .5 }, 'Source'], ['SpawnEffect', { m_effectType: 'Sparkles' }, 'Source']]);
  for (const z of [16]) for (let x = 6; x < len - 10; x += 12) b.obj('Schneewehe', { prop: b.assets.wolke, pos: [x + (z > 0 ? 5 : 0), -.1, z * 1.15], scale: [1.6, .8, 1.2], mat, col: 'None' });
  if (!T) {
    for (let k = 1; k * C.measureEvery <= C.lengthMeters; k++) { const x = k * C.measureEvery; b.zone(x + ' m', { pos: [x + 2.4, 50, 0], size: [4.8, 104, 40] }, { Enter: [['ChangeScore', { m_operation: 'Add', m_value: C.measureEvery }, 'Source']] }, { OneUsePerPlayer: true });
      if (x % 10 === 0) b.obj('Strich', { prop: PROPS.cube, pos: [x, .02, 0], scale: [x % 50 ? .15 : .5, .04, 26], tint: x % 50 ? '#7fb6da' : '#ff5a4a', col: 'None', shadow: 'Off' });
      if (x % 25 === 0) { b.obj('Schild', { prop: PROPS.cube, pos: [x, 2.6, 15], scale: [5.4, 2.6, .3], tint: x % 50 ? '#2f6fa8' : '#d8362c', col: 'None' }); for (const s of [-2, 2]) b.obj('Pfosten', { prop: PROPS.cube, pos: [x + s, .7, 15.05], scale: [.25, 1.6, .2], tint: '#6b4a2f', col: 'None' }); const t = b.obj('Schildtext', { kind: 'text', pos: [x, 2.6, 14.8] }); b.set(t, 'ModText', { Text: x + ' m', FontSize: 16, Size: { x: 6, y: 3 }, Color: rgb('#ffffff'), OutlineThickness: .2 }); } }
  } else {
    // Zielwand: taucht jede Runde mit dem Orca auf zufälliger Höhe auf. Zonen sind um die halbe Körperhöhe schmaler als die Farbbänder
    const targets = []; for (const h of T.heights) targets.push(await b.prefab('Ziel_' + h, 'empty', async r => {
      const w = b.obj('Heber', { parent: r, pos: [T.distance, -12, 0] }); b.obj('Zielwand', { prop: b.assets.zielwand, parent: w, mat, col: 'None' }); for (const z of [-8, 0, 8]) b.obj('Orca', { prop: b.assets.orca, parent: w, pos: [3.4, -7.5, z], rot: [-78, -90, 0], scale: 2, mat, col: 'None' });
      T.bands.forEach((q, i) => b.zone('Ring ' + q, { parent: w, pos: [-1.8, 0, 0], size: [1, (q - HALF) * 2, 40] }, { Enter: [['ChangeScore', { m_operation: 'Add', m_value: T.points[i] }, 'Source'], ...(i ? [] : [['SpawnEffect', { m_effectType: 'Confetti' }, 'Source'], ['PlaySound', { m_clip: b.assets.fanfare, m_volume: .8 }, 'Source']])] }, { OneUsePerPlayer: true })); // die Wand entsteht jede Runde neu, die Sperre gilt also je Runde
      const last = T.bands.at(-1); b.zone('Kleben', { parent: w, pos: [-.7, 0, 0], size: [1.2, (last - HALF) * 2 + .4, 40] }, { Enter: [['ChangeVelocity', vel('Set', 'Up', 0), 'Source'], ['ModifyPlayer', { m_playerActionType: 'Gravity', m_gravity: { x: 0, y: 0, z: 0 } }, 'Source'], ['PlaySound', { m_clip: b.assets.platsch, m_volume: 1 }, 'Source']] });
      b.logic(r, 'Start', [['PlayTweenAnimation', tween('LocalPosition', 'easeOutBack', T.riseSeconds, [T.distance, -12, 0], [T.distance, h, 0]), 'Advanced', [w]]]); b.logic(r, 'RoundEnd', [['Wait', { m_seconds: 1.5 }], ['Kill', null, 'Receiver']], null, 1);
    })); b.logic(ctl, 'RoundStart', [['SpawnPrefab', { m_prefabs: targets }, 'Receiver']], null, 2);
  }
  // Kulisse
  const D = async (n, gu, pos, rot, scale) => b.obj(n, { prop: await b.find(n, gu), pos, rot, scale, col: 'None' });
  for (let i = 0, x = -30; x < len + 40; i++, x += 45) await D('Mountains Snow 0' + (i % 3 + 1), '', [x, -2, 75 + (i % 2) * 15], [0, i * 70, 0], 1);
  for (let i = 0, x = 12; x < len; i++, x += 19) await D(i % 3 ? 'Tree Pine 01 Snow' : 'Iceberg 0' + (i % 2 + 1), i % 3 ? '66523f08' : '', [x, 0, 24 + (i * 7 % 5) * 3], [0, i * 50, 0], 1);
  for (let i = 0; i < (T ? 9 : 44); i++) b.obj('Wolke', { prop: b.assets.wolke, pos: [(i * 37.7) % (len + 20) - 5, 20 + (i * 17) % (T ? 20 : 52), 22 + (i * 11) % 26], scale: .9 + (i % 4) * .3, mat, col: 'None', shadow: 'Off' });
  await D('Snow Flag 01', '', [-3, H + .3, 12], [0, 0, 0], 1); await D('Snow Tent 01', '', [-9, H + .3, 5], [0, 140, 0], 1);
  b.spawns(Array.from({ length: 8 }, (_, i) => ({ pos: [0, H + .05, laneZ(i)], rot: [0, 90, 0] })));
  b.player('onFirstSpawnTrigger', [['SetPlayerVisual', { m_prefab: penguin, m_recolorPrefabUsingPlayerColor: false }, 'Receiver'], ['GiveMinigameItem', { m_item: slap }, 'Receiver']]);
  b.settings('minigameSettings', { NumberOfRounds: C.rounds, EndConditions: 'Timer', PlacementCondition: 'MostPoints', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: C.durationSeconds });
  b.settings('playerSettings', { ChosenPlayerType: 'TopDown', movementSpeed: 0, movementDecelaration: P.player.iceFriction, midAirMovementAcceleration: 0, playerGravity: P.player.gravity, canJump: false, canPunch: false, respawnEnabled: false, useHealth: false });
  const K = C.camera; b.settings('playerSettings', { topDownCameraMode: K.mode, topDownCameraDistance: K.distance, topDownCameraViewAngle: K.angle, topDownCameraPositionOffset: { x: K.offset[0], y: K.offset[1], z: K.offset[2] } });
  b.settings('lighting', { preset: 'Winter' }); b.settings('music', { Music: await b.find('Wowhere Land', '', 'AudioClip'), MusicVolume: .3 });
  b.settings('details', { description: T ? `Der Yeti schlägt dich auf die Zielwand! Die Falltür geht nach ${S.waitMin} bis ${S.waitMax} Sekunden auf. Drück im Fallen EINMAL "Item benutzen" (linke Maustaste): früh = tief, spät = hoch. Die Wand taucht jede Runde auf einer anderen Höhe auf.\nRot 50, Blau 20, Weiß 10 Punkte. ${C.rounds} Versuche, alle zählen. Bots spielen nicht mit.`
    : `Pinguin-Weitschlag: Die Falltür geht nach ${S.waitMin} bis ${S.waitMax} Sekunden auf. Drück im Fallen EINMAL "Item benutzen" (linke Maustaste): Je später der Yeti dich trifft, desto weiter fliegst du. Zu spät = Bauchlandung!\n${C.rounds} Versuche, deine beste Weite in Metern zählt. Bots spielen nicht mit.` });
  await b.preview('vorschau_yeti_' + id, T ? [[-9, 21, -21], [17, 19, 3]] : [[8.5, 4.4, -17], [2.2, 5.4, -4]], T ? 'ORCA SLAP' : 'YETI-WEITSCHLAG', T ? 'Triff genau die Mitte' : 'So spät wie möglich - aber nicht zu spät', '#7fe0ff', () => {
    if (T) { b.obj('Foto', { prop: b.assets.zielwand, pos: [T.distance, 22, 0], mat }); b.obj('Foto', { prop: b.assets.orca, pos: [T.distance + 3.4, 14.5, -6], rot: [-78, -90, 0], scale: 2, mat }); for (const [x, y, z] of [[8, 21, -5], [16, 23.5, 0], [-1, 17.5, -8]]) b.obj('Foto', { prop: b.assets.pinguin_flug, pos: [x, y, z], rot: [-12, 90, 0], scale: 1.8, mat }); }
    else { b.obj('Foto', { prop: b.assets.yeti, pos: [-.2, 0, -8], rot: [0, 150, 0], mat, scale: 1.3 }); b.obj('Foto', { prop: b.assets.keule, pos: [1.1, 2.4, -7.6], rot: [0, 0, -50], mat, scale: 1.2 }); b.obj('Foto', { prop: b.assets.pinguin_flug, pos: [5.2, 5.2, -7.5], rot: [-20, 90, 0], scale: 1.9, mat }); }
  });
  const v = await b.finish(); console.log(C.modName, 'gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 700));
}
try { for (const i of ids.length ? ids : ['weit', 'orca']) await build(i); } catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
