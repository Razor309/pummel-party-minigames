// Baut MCP_Yeti_Weitschlag und MCP_Yeti_OrcaSlap aus yeti.params.json. node yeti.mjs [weit|orca] [bild]
// Flugrichtung +X, Bahnen nebeneinander in Z, Kamera schaut von der Seite (+Z)
import fs from 'node:fs'; import { connect } from './lib/pmcp.mjs'; import { Builder, PROPS, rnd, rgb } from './lib/build.mjs';
const P = JSON.parse(fs.readFileSync(new URL('./yeti.params.json', import.meta.url))); const m = await connect(); const ids = ['weit', 'orca'].filter(k => process.argv.includes(k)); 
const vel = (op, dir, speed, c) => ({ m_operation: op, m_space: 'World', m_localTarget: 'Receiver', m_velocityDir: dir, m_speed: speed, ...(c ? { m_customDir: { x: c[0], y: c[1], z: c[2] } } : {}) });
const tween = (type, ease, time, from, to) => ({ m_tweenType: type, m_easeType: ease, m_time: time, m_startValueType: from ? 'Specific' : 'Current', ...(from ? { m_startValue: { x: from[0], y: from[1], z: from[2] } } : {}), m_endValueType: 'Specific', m_endValue: { x: to[0], y: to[1], z: to[2] } });
async function build(id) {
  const C = P.variants[id], T = C.target, S = { ...P.start, ...C.start }, H = S.height, L = { ...P.player, ...C.player }, M = C.meter || 1, X = C.start?.fallLine || 0, t0 = Date.now(); const b = await new Builder(m).open(C.modName); const laneZ = i => (i - (P.lanes.count - 1) / 2) * P.lanes.width;
  await b.import('palette', 'pinguin', 'pinguin_flug', 'yeti', 'keule', 'klippe', 'falltuer', 'wolke', 'schlag_keule', 'boing', 'platsch', 'fanfare', 'plopp', ...(T ? ['zielwand', 'orca'] : ['zielkreis']));
  const mat = await b.material('palette', { _MainTex: b.assets.palette, _Glossiness: 0.15, _Metallic: 0 }); const ice = await b.material('eis', { _Color: { r: .72, g: .9, b: 1, a: 1 }, _Glossiness: 0.75, _Metallic: 0 });
  // SetPlayerVisual übernimmt die Größe des Kollisionskörpers aus den Collidern des Prefabs: ohne Collider wäre er null groß.
  // Dieser Collider löst Zonen zusätzlich aus (doppelte Treffer). Deshalb nur eine dünne Scheibe ganz oben: Größe zählt ab Fußpunkt, berührt aber die flache Abprallzone nie
  const look = (n, asset, pos, scale) => b.prefab(n, 'empty', async r => { b.obj('Modell', { prop: b.assets[asset], parent: r, col: 'None', mat, pos, scale }); const k = b.obj('Koerper', { parent: r, pos: [0, 1.45, 0] }); b.comp(k, 'ModBoxCollider', { size: { x: .8, y: .1, z: .8 } }); });
  const penguin = await look('Pinguin', 'pinguin', [0, 0, 0]); const flying = await look('Pinguin_Flug', 'pinguin_flug', [0, T ? -.22 : -.24, 0], T ? 1.6 : 1);
  const HALF = .75; // halbe Höhe des Kollisionskörpers
  const nothing = await b.prefab('Nichts', 'empty', async () => {});
  // Keulenschwung: erscheint beim Knopfdruck am Pinguin, schwingt durch und verschwindet
  const swing = !T ? null : await b.prefab('Keulenschwung', 'empty', async r => { const k = b.obj('Keule', { prop: b.assets.keule, parent: r, col: 'None', mat, pos: [-1.6, -2.4, 0], rot: [0, 0, 80], scale: 1.15 });
    b.logic(r, 'Start', [['PlayTweenAnimation', tween('LocalRotation', 'easeOutCubic', .22, [0, 0, 80], [0, 0, -75]), 'Advanced', [k]], ['Wait', { m_seconds: .45 }], ['Kill', null, 'Receiver']]); });
  const slap = !T ? null : await b.prefab('Schlag', 'item', async r => {
    b.set(r, 'ModItem', { ItemType: 'Carried' }); b.set(r, 'ModItem', { ItemPrefab: nothing, Cooldown: .5, HasLimitedUses: true, CanBeDropped: true, UniquePickup: false, DropOnDeath: false, UniqueDropPrefab: true }); b.set(r, 'ModItem', { DropAfterUses: 1, DisappearWhenDropped: true, DroppedItemPrefab: nothing }); b.set(r, 'ModItem', { CanBeDropped: false });
    const at = { guid: r, component: 'ModItem', trigger: 'OnUseTrigger' };
    b.act(at, 'ChangeVelocity', vel('Multiply', 'Custom', 1, [1, -C.slap.factor, 1]), 'Source'); b.act(at, 'ChangeVelocity', vel('Add', 'Custom', C.slap.push, [1, 0, 0]), 'Source');
    b.act(at, 'SetPlayerVisual', { m_prefab: flying, m_recolorPrefabUsingPlayerColor: false }, 'Source'); b.act(at, 'PlaySound', { m_clip: b.assets.schlag_keule, m_volume: 1 }, 'Source'); b.act(at, 'SpawnPrefab', { m_prefabs: [swing] }, 'Source'); b.act(at, 'SpawnEffect', { m_effectType: 'Sparkles' }, 'Source');
  });
  const W = T ? null : await throwParts();
  // Weitschlag: Absprung, Schlag je Bahn und das Schlagfenster neben dem Yeti
  async function throwParts() {
    const Q = C.hit, item = async (n, slot, trigger, acts, uses = 1) => b.prefab(n, 'item', async r => {
      b.set(r, 'ModItem', { ItemType: 'Carried' }); b.set(r, 'ModItem', { ItemPrefab: nothing, Cooldown: .3, HasLimitedUses: !!uses, CanBeDropped: true, UniquePickup: false, DropOnDeath: false, UniqueDropPrefab: true, ItemSlot: slot }); b.set(r, 'ModItem', { ...(uses ? { DropAfterUses: uses } : {}), DisappearWhenDropped: true, DroppedItemPrefab: nothing }); b.set(r, 'ModItem', { CanBeDropped: false });
      for (const [t, p, f = 'Source'] of acts) b.act({ guid: r, component: 'ModItem', trigger }, t, p, f); });
    const visual = v => ['SetPlayerVisual', { m_prefab: v, m_recolorPrefabUsingPlayerColor: false }, 'Source'], gravity = g => ['ModifyPlayer', { m_playerActionType: 'Gravity', m_gravity: { x: 0, y: -9.81 * g / L.gravity, z: 0 } }, 'Source'], sound = (c, v = 1) => ['PlaySound', { m_clip: b.assets[c], m_volume: v }, 'Source'];
    const headDown = (n, y, feet) => /* feet: flache Scheibe an den Füßen, etwas vor dem runden Körper, damit die Stufen des Schlagfensters genau nach Höhe greifen */ b.prefab(n, 'empty', async r => { b.obj('Modell', { prop: b.assets.pinguin, parent: r, col: 'None', mat, pos: [0, y, 0], rot: [180, 0, 0] }); for (const [h, z] of feet ? [[1.45, 0], [.05, .2]] : [[1.45, 0]]) { const k = b.obj('Koerper', { parent: r, pos: [0, h, z] }); b.comp(k, 'ModBoxCollider', { size: { x: .8, y: .1, z: .8 } }); } });
    const diving = await headDown('Pinguin_Sturz', 1.5, true), stuck = await headDown('Pinguin_Steckt', 1.05);
    // Schwung wie beim Baseball: waagerecht um die Hochachse, auf der Kameraseite nach vorn durch den Zielkreis
    const swing = await b.prefab('Keulenschwung', 'empty', async r => { const k = b.obj('Drehpunkt', { parent: r, rot: [0, 150, 0] }); b.obj('Keule', { prop: b.assets.keule, parent: k, col: 'None', mat, rot: [0, 0, -90] }); b.logic(r, 'Start', [['PlayTweenAnimation', tween('LocalRotation', 'easeOutCubic', .2, [0, 150, 0], [0, -50, 0]), 'Advanced', [k]], ['Wait', { m_seconds: .7 }], ['Kill', null, 'Receiver']]); });
    const jump = await item('Absprung', 'RightHand', 'OnUseTrigger', [['ChangeVelocity', vel('Set', 'Custom', 1, [...S.hop, 0])], visual(diving), sound('plopp')]);
    // Trägt nur, wer zu steil getroffen wurde. Die Abprallzone nimmt es ab, und erst dieses Ablegen lässt ihn stecken
    const sticks = await item('Bleibt_stecken', 'Back', 'OnDropTrigger', [['ChangeVelocity', vel('Set', 'Up', 0)], visual(stuck), sound('platsch')], 0);
    const clubAt = i => [-.3, Q.aim + .75, laneZ(i) + .2], slaps = []; for (let i = 0; i < P.lanes.count; i++) slaps.push(await item('Schlag_' + (i + 1), 'RightHand', 'OnUseTrigger', [['ChangeVelocity', vel('Set', 'Custom', C.slap.push, [1, 0, 0])], gravity(0) /* bis zum Treffer: So zählt genau die Höhe beim Klick, egal bei welcher Bildrate */, sound('schlag_keule', .3), ['SpawnPrefab', { m_prefabs: [swing], m_spawnAtPosition: true, m_position: { x: clubAt(i)[0], y: clubAt(i)[1], z: clubAt(i)[2] } }, '0']]));
    // Das Schlagfenster entsteht jede Runde neu, weil "einmal je Spieler" sonst über Runden gilt. Jede Stufe reicht vom Boden bis zu ihrer Höhe: Der Spieler betritt genau die,
    // deren Oberkante über seinen Füßen liegt; ihre Beiträge ergeben zusammen den Abflug für seine Treffhöhe. Wer steigt, entfernt sich von den übrigen Stufen
    const lin = (f, pts) => { for (let i = 1; i < pts.length; i++) if (f <= pts[i][0]) { const [a, c] = pts[i - 1], [d, e] = pts[i]; return c + (e - c) * (f - a) / (d - a); } return pts.at(-1)[1]; };
    const tops = []; for (let f = Q.miss; f > .01; f -= Q.step) tops.push(f);
    // Zielkreis (Wunsch Daniel): Ist der Pinguin ganz darin, ist der Schlag gut. Q.aim = Füße über dem Eis beim besten Klick, der Pinguin ist 1,5 hoch
    const glow = await b.material('zielkreis', { _Color: { r: 1, g: .55, b: .05, a: 1 }, Emission: true, _EmissionColor: { r: 1, g: .45, b: .02 }, _Glossiness: 0 });
    const window = await b.prefab('Schlagfenster', 'empty', async r => {
      const add = (n, top, acts) => b.zone(n, { parent: r, pos: [X + 1.75, (top - 1) / 2, 0], size: [.3, top + 1, 60] }, { Enter: acts }, { OneUsePerPlayer: true });
      // Liegt hinter dem Fenster und nimmt den Anschub wieder weg: Ein Luftschlag fliegt über das Fenster hinweg und fällt dahinter herunter
      // Dabei verschwindet auch die ruhende Keule dieser Bahn, denn der Yeti hat sie gerade geschwungen
      for (let i = 0; i < P.lanes.count; i++) { const k = b.obj('Keule in Ruhe', { prop: b.assets.keule, parent: r, col: 'None', mat, pos: clubAt(i), rot: [0, 0, 12] }), z = b.obj('Zielkreis', { prop: b.assets.zielkreis, parent: r, col: 'None', mat: glow, shadow: 'Off', off: true, pos: [X, Q.aim + .75, laneZ(i)] });
        // Erscheint erst beim Absprung dieser Bahn, sonst stehen acht Kreise hintereinander und man findet den eigenen nicht
        b.zone('Abgesprungen ' + (i + 1), { parent: r, pos: [-.4, H + 1, laneZ(i)], size: [1, 5, 1.6] }, { Enter: [['SetActive', { m_newState: 'Enabled' }, 'Advanced', [z]]] }, { OneUsePerPlayer: true });
        b.zone('Schwung vorbei ' + (i + 1), { parent: r, pos: [X + 4.1, H / 2 + 3, laneZ(i)], size: [2, H + 8, 2.6] }, { Enter: [['ChangeVelocity', vel('Add', 'Custom', C.slap.push, [-1, 0, 0]), 'Source'], gravity(L.flightGravity), ['SetActive', { m_newState: 'Disabled' }, 'Advanced', [k, z]]] }, { OneUsePerPlayer: true }); }
      let last = [0, 0];
      tops.forEach((f, i) => { const mid = (f + (tops[i + 1] || 0)) / 2, now = [lin(mid, Q.forward), lin(mid, Q.up)], d = [now[0] - last[0], now[1] - last[1], 0]; last = now;
        add('Treffhoehe ' + f.toFixed(2), f, [['ChangeVelocity', vel('Add', 'Custom', 1, d), 'Source'], ...(i ? [] : [gravity(L.flightGravity), sound('schlag_keule'), ['SpawnEffect', { m_effectType: 'Sparkles' }, 'Source'], ['Wait', { m_seconds: .05 }], visual(flying)] /* Figur erst danach tauschen: Sonst verschwindet der Körper, bevor alle Stufen ausgelöst haben */)]); });
      // So hoch kommt nur, wer zu steil getroffen wurde
      b.zone('Zu steil', { parent: r, pos: [X + 4 + 100, Q.steepHeight + 20, 0], size: [200, 40, 60] }, { Enter: [['GiveMinigameItem', { m_item: sticks }, 'Source']] }, { OneUsePerPlayer: true });
      for (let i = 0; i < P.lanes.count; i++) b.zone('Falllinie ' + (i + 1), { parent: r, pos: [X + 1, H - 2.5, laneZ(i)], size: [1.2, 9, 1.6] }, { Enter: [['ChangeVelocity', vel('Multiply', 'Custom', 1, [0, 1, 1]), 'Source'], ['GiveMinigameItem', { m_item: slaps[i] }, 'Source']] }, { OneUsePerPlayer: true });
      b.logic(r, 'RoundEnd', [['Wait', { m_seconds: .5 }], ['Kill', null, 'Receiver']]);
    });
    return { jump, window };
  }
  // Start: Klippe, Falltür je Bahn, Yetis
  b.obj('Klippe', { prop: b.assets.klippe, pos: [0, H, 0], mat, col: 'None' }); const cl = b.obj('Klippe Boden', { pos: [-8.2, H / 2, 0] }); b.comp(cl, 'ModBoxCollider', { size: { x: 14, y: H, z: 32 } });
  const ctl = b.obj('Rundenlogik', {});
  if (T) { const doors = b.obj('Falltueren', {}); for (let i = 0; i < P.lanes.count; i++) b.obj('Falltuer', { prop: b.assets.falltuer, parent: doors, pos: [0, H, laneZ(i)], mat, col: 'None' });
  const db = b.obj('Falltuer Boden', { parent: doors, pos: [0, H - .5, 0] }); b.comp(db, 'ModBoxCollider', { size: { x: 2.4, y: 1, z: 32 } });
  for (let i = 0; i < P.lanes.count; i += 2) b.obj('Yeti', { prop: b.assets.yeti, pos: [2.4, 0, laneZ(i) + P.lanes.width / 2], rot: [0, -115, 0], mat, col: 'None', scale: 1.05 });
  b.logic(ctl, 'RoundStart', [['Wait', { m_seconds: rnd(S.waitMin, S.waitMax) }], ['PlaySound', { m_clip: b.assets.plopp, m_volume: 1 }], ['SetActive', { m_newState: 'Disabled' }, 'Advanced', [doors]]]);
  b.logic(ctl, 'RoundEnd', [['Wait', { m_seconds: .5 }], ['SetActive', { m_newState: 'Enabled' }, 'Advanced', [doors]]], null, 1); }
  else { b.logic(ctl, 'RoundStart', [['SpawnPrefab', { m_prefabs: [W.window], m_spawnAtPosition: true }, '0']]); for (let i = 0; i < P.lanes.count; i++) b.obj('Yeti', { prop: b.assets.yeti, pos: [0, 0, laneZ(i) + 1.1], rot: [0, 150, 0], mat, col: 'None', scale: .8 }); }
  // Eis und Abprallzone
  const len = T ? 90 : C.lengthMeters * M + 30; const g = b.obj('Eis', { prop: PROPS.cube, pos: [len / 2 - 15, -.5, 0], scale: [len + 30, 1, 60], mat: ice, col: 'None' }); const gb = b.obj('Eis Boden', { pos: [len / 2 - 15, -1, 0] }); b.comp(gb, 'ModBoxCollider', { size: { x: len + 30, y: 2, z: 60 } });
  // Abprallen in zwei Stufen: Bei 45 m/s fällt der Pinguin fast 1 m je Physikschritt. Die hohe Zone bremst, die flache kehrt um; zusammen ergibt das den Abprallfaktor
  const flip = .8, brake = C.bounce / flip, iceZone = (n, h, f, fx) => b.zone(n, { pos: [C.noBounceUntil + len / 2, h / 2, 0], size: [len, h, 60] }, { Enter: [['ChangeVelocity', vel('Multiply', 'Custom', 1, [1, f, 1]), 'Source'], ...fx] });
  if (T) { iceZone('Abprall bremsen', 5, Math.sqrt(brake), []) /* löst doppelt aus */; iceZone('Abprall', 1.3, -flip, [['PlaySound', { m_clip: b.assets.boing, m_volume: .5 }, 'Source'], ['SpawnEffect', { m_effectType: 'Sparkles' }, 'Source']]); }
  else { // hoch genug, dass auch bei 30 Bildern je Sekunde ein Bild in der Zone liegt, bevor er aufkommt
    b.zone('Abprall', { pos: [X + C.noBounceUntil + len / 2, C.bounceZone / 2, 0], size: [len, C.bounceZone, 60] }, { Enter: [['ChangeVelocity', vel('Multiply', 'Custom', 1, [C.bounceForward, -C.bounce, 1]), 'Source'], ['PlaySound', { m_clip: b.assets.boing, m_volume: .5 }, 'Source'], ['SpawnEffect', { m_effectType: 'Sparkles' }, 'Source'], ['DropMinigameItem', { m_itemSlot: 'Back' }, 'Source']] });
    // Wer unten ankommt, ohne geschlagen zu haben, hat den Wurf vertan: Schläger weg
    b.zone('Unten angekommen', { pos: [X / 2 + 2.1, -.4, 0], size: [X + 6.4, 1.1, 60] }, { Enter: [['DropMinigameItem', { m_itemSlot: 'RightHand' }, 'Source'], ['DropMinigameItem', { m_itemSlot: 'Back' }, 'Source']] }); }
  for (const z of [16]) for (let x = 6; x < len - 10; x += 12) b.obj('Schneewehe', { prop: b.assets.wolke, pos: [x + (z > 0 ? 5 : 0), -.1, z * 1.15], scale: [1.6, .8, 1.2], mat, col: 'None' });
  if (!T) {
    // Die erste Marke steht hinter dem Yeti und zählt gleich alles bis dorthin, damit ein Luftschlag 0 bleibt
    const k0 = 3; for (let k = k0; k * C.measureEvery <= C.lengthMeters; k++) b.zone(k * C.measureEvery + ' m', { pos: [X + k * C.measureEvery * M + .4 + 1.2, 25, 0], size: [2.4, 54, 40] }, { Enter: [['ChangeScore', { m_operation: 'Add', m_value: C.measureEvery * (k === k0 ? k0 : 1) }, 'Source']] }, { OneUsePerPlayer: true });
    for (let e = 10; e <= C.lengthMeters; e += 10) { const x = X + e * M; b.obj('Strich', { prop: PROPS.cube, pos: [x, .02, 0], scale: [e % 50 ? .1 : .35, .04, 26], tint: e % 50 ? '#7fb6da' : '#ff5a4a', col: 'None', shadow: 'Off' });
      if (e % 50 === 0) { b.obj('Schild', { prop: PROPS.cube, pos: [x, 2.6, 15], scale: [5.4, 2.6, .3], tint: e % 100 ? '#2f6fa8' : '#d8362c', col: 'None' }); for (const s of [-2, 2]) b.obj('Pfosten', { prop: PROPS.cube, pos: [x + s, .7, 15.05], scale: [.25, 1.6, .2], tint: '#6b4a2f', col: 'None' }); const t = b.obj('Schildtext', { kind: 'text', pos: [x, 2.6, 14.8] }); b.set(t, 'ModText', { Text: e + ' m', FontSize: 16, Size: { x: 6, y: 3 }, Color: rgb('#ffffff'), OutlineThickness: .2 }); } }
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
  b.spawns(Array.from({ length: 8 }, (_, i) => ({ pos: [T ? 0 : S.ledgeX, H + .05, laneZ(i)], rot: [0, 90, 0] })));
  b.player('onFirstSpawnTrigger', [['SetPlayerVisual', { m_prefab: penguin, m_recolorPrefabUsingPlayerColor: false }, 'Receiver'], ['GiveMinigameItem', { m_item: T ? slap : W.jump }, 'Receiver']]);
  b.settings('minigameSettings', { NumberOfRounds: C.rounds, EndConditions: 'Timer', PlacementCondition: 'MostPoints', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: C.durationSeconds });
  b.settings('playerSettings', { ChosenPlayerType: 'TopDown', movementSpeed: 0, movementDecelaration: L.iceFriction, midAirMovementAcceleration: 0, playerGravity: L.gravity, canJump: false, canPunch: false, respawnEnabled: false, useHealth: false });
  const K = C.camera; b.settings('playerSettings', { topDownCameraMode: K.mode, topDownCameraDistance: K.distance, topDownCameraViewAngle: K.angle, topDownCameraPositionOffset: { x: K.offset[0], y: K.offset[1], z: K.offset[2] } });
  b.settings('lighting', { preset: 'Winter' }); b.settings('music', { Music: await b.find('Wowhere Land', '', 'AudioClip'), MusicVolume: .3 });
  b.settings('details', { description: T ? `Lass dich vom Yeti genau in die Mitte der Zielwand schlagen! Wenn sich die Falltür öffnet, drücke im Fallen einmal „Gegenstand benutzen“. Drückst du früh, fliegst du tief, drückst du spät, fliegst du hoch. Sei vorsichtig – die Wand ist jede Runde auf einer anderen Höhe! Wer nach ${C.rounds} Versuchen die meisten Punkte hat, gewinnt.\n<color=yellow>Bots spielen in diesem Minispiel nicht mit.</color>`
    : `Fliege als Pinguin so weit wie möglich! Drücke „Gegenstand benutzen“, um zu springen, und noch einmal, damit der Yeti zuschlägt. Warte, bis dein Pinguin im orangefarbenen Kreis ist. Sei vorsichtig – zu früh schlägt der Yeti daneben, zu spät rutschst du nur über das Eis! Du hast ${C.rounds} Versuche. Wer am weitesten fliegt, gewinnt.\n<color=yellow>Bots spielen in diesem Minispiel nicht mit.</color>` });
  await b.preview('vorschau_yeti_' + id, T ? [[-9, 21, -21], [17, 19, 3]] : [[8.5, 4.4, -17], [2.2, 5.4, -4]], T ? 'ORCA SLAP' : 'YETI-WEITSCHLAG', T ? 'Triff genau die Mitte' : 'Klick 1: springen - Klick 2: schlagen', '#7fe0ff', () => {
    if (T) { b.obj('Foto', { prop: b.assets.zielwand, pos: [T.distance, 22, 0], mat }); b.obj('Foto', { prop: b.assets.orca, pos: [T.distance + 3.4, 14.5, -6], rot: [-78, -90, 0], scale: 2, mat }); for (const [x, y, z] of [[8, 21, -5], [16, 23.5, 0], [-1, 17.5, -8]]) b.obj('Foto', { prop: b.assets.pinguin_flug, pos: [x, y, z], rot: [-12, 90, 0], scale: 1.8, mat }); }
    else { b.obj('Foto', { prop: b.assets.yeti, pos: [-.2, 0, -8], rot: [0, 150, 0], mat, scale: 1.3 }); b.obj('Foto', { prop: b.assets.keule, pos: [1.1, 2.4, -7.6], rot: [0, 0, -50], mat, scale: 1.2 }); b.obj('Foto', { prop: b.assets.pinguin_flug, pos: [5.2, 5.2, -7.5], rot: [-20, 90, 0], scale: 1.9, mat }); }
  });
  const v = await b.finish(); console.log(C.modName, 'gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 700));
}
try { for (const i of ids.length ? ids : ['weit', 'orca']) await build(i); } catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
