// Baut „Eulenblick“ (Vorbild Rotes Licht, grünes Licht) aus rotlicht.params.json: node rotlicht.mjs [test|punkte]
// "test": Prüfstand MCP_Eulenblick_Test nur für die Bewegungserkennung. "punkte": MCP_Eulenblick_Punkte, das Spiel ohne Gitter, damit Bots ankommen. TROCKEN=1: nur prüfen, ohne Spiel (tools/chamber-trocken.mjs)
import fs from 'node:fs'; import { Builder, PROPS, rgb } from './lib/build.mjs'; import { streifen, takt } from './lib/rotlicht-takt.mjs'; import { HINDERNISSE, HOEHE, STARTS, wege } from './lib/rotlicht-arena.mjs';
const trocken = !!process.env.TROCKEN, { connect } = await import(trocken ? './tools/chamber-trocken.mjs' : './lib/pmcp.mjs');
const P = JSON.parse(fs.readFileSync(new URL('./rotlicht.params.json', import.meta.url))), test = process.argv.includes('test'); const punkte = process.argv.includes('punkte');
// Figur: gleiche Werte im Prüfstand und im Spiel
function figur(b, schubsen) {
  b.settings('playerSettings', { ChosenPlayerType: 'ThirdPerson', movementSpeed: P.player.speed, movementAcceleration: P.player.acceleration, movementDecelaration: P.player.deceleration, stepOffset: P.player.stepOffset, canJump: P.player.jump, jumpSpeed: P.player.jumpSpeed, playerGravity: P.player.gravity, canPunch: schubsen, respawnEnabled: true, useHealth: false });
  b.settings('playerSettings', { respawnTime: P.respawn.seconds, respawnInvulnerableTime: P.respawn.invulnerableSeconds, ...(schubsen ? { punchDamage: 0, punchStunsTarget: false, punchRechargeSpeed: P.push.pauseSeconds } : {}) });
}
// Das eigentliche Spiel. ohneGitter: niemand wird erwischt, damit Bots ankommen (Prüfung der Punkte)
async function spiel(b, ohneGitter) {
  const { length: L, width: W, bank: U, goal: Z } = P.track, A = b.assets, T = P.texts.de, S = P.volumes, v3 = (x, y, z) => ({ x, y, z });
  const MOD = ['el_mauer_1', 'el_mauer_2', ...[1, 2, 3, 4].flatMap(i => ['el_haus_' + i, `el_haus_${i}_licht`]), 'el_bruecke', 'el_eule_koerper', 'el_eule_kopf', 'el_augen', 'el_ampel', 'el_pfeil', 'el_balken', 'el_kiste', 'el_boot_1', 'el_boot_2', 'el_schneeblock', 'el_sperre', 'el_eis', 'el_ziellinie', 'el_fleck', 'el_wolke', 'el_strahl', 'el_laterne', 'el_laterne_licht'];
  await b.import('el_palette', ...MOD, 'el_gruen', 'el_rot', 'el_klick', 'el_erwischt', 'el_ziel', 'el_stoss', 'el_wind');
  const mat = await b.material('el_palette', { _MainTex: A.el_palette, _Glossiness: .08, _Metallic: 0 }), eis = await b.material('el_eis', { _Color: rgb('#a9d8ea'), _Glossiness: .8, _Metallic: 0 });
  const leucht = (n, f, r, g, bl) => b.material(n, { _Color: rgb(f), Emission: true, _EmissionColor: { r, g, b: bl }, _Glossiness: 0 }), mGruen = await leucht('el_gruen_licht', '#22e06a', .1, 1.5, .45), mRot = await leucht('el_rot_licht', '#ff2b3a', 1.7, .1, .14), mWarm = await leucht('el_warm', '#ffd98a', 1.0, .72, .3), mAuge = await leucht('el_auge', '#fff1b0', 2, 1.6, .5), mWeiss = await b.material('el_strahl', { _Color: { r: 1, g: .97, b: .8, a: .3 }, _Mode: 'Transparent', Emission: true, _EmissionColor: { r: .35, g: .3, b: .2 }, _Glossiness: 0 });
  const teil = (n, prop, pos, o = {}) => b.obj(n, { prop: A[prop], pos, mat, col: 'None', ...o }), wuerfel = (n, pos, scale, o = {}) => b.obj(n, { prop: PROPS.cube, pos, scale, col: 'None', ...o }), kasten = (n, pos, size) => b.comp(b.obj(n, { pos }), 'ModBoxCollider', { size: v3(...size) });
  const skala = (g, zeit, a, z, ease = 'easeOutCubic') => ['PlayTweenAnimation', { m_tweenType: 'LocalScale', m_easeType: ease, m_time: zeit, m_startValueType: 'Specific', m_startValue: v3(...a), m_endValueType: 'Specific', m_endValue: v3(...z) }, 'Advanced', g];
  // Sperre gegen Schubsen bei Rot: unsichtbare Pistole, die nie schießt. Wer eine Waffe hält, kann nicht schlagen (im Spiel bestätigt bei „Letzte Kugel“)
  const nichts = await b.prefab('Nichts', 'empty', async () => {}), sperre = await b.prefab('Haende_still', 'item', async r => { b.set(r, 'ModItem', { ItemType: 'Weapon', WeaponType: 'Gun' }); b.set(r, 'ModItem', { ItemPrefab: nichts, CanBeDropped: true, UniquePickup: true, DropOnDeath: true, ItemSlot: 'RightHand', Cooldown: 1e6, HasLimitedUses: false }); b.set(r, 'ModItem', { DisappearWhenDropped: true }); b.set(r, 'ModItem', { CanBeDropped: false }); });
  // Erwischt: Lichtstrahl von oben, Schneewolke, Knall. Der Fleck im Eis bleibt bis zum Ende liegen
  const blitz = await b.prefab('Erwischt', 'empty', async r => { const s = b.obj('Strahl', { prop: A.el_strahl, parent: r, mat: mWeiss, col: 'None', shadow: 'Off' }), w = [[-.5, .4, .1], [.5, .5, -.2], [0, .8, .3]].map(p => b.obj('Wolke', { prop: A.el_wolke, parent: r, pos: p, scale: .2, mat, col: 'None', shadow: 'Off' })), l = b.obj('Licht', { kind: 'pointLight', parent: r, pos: [0, 1.6, 0] }); b.set(l, 'ModLight', { range: 4, intensity: 1.2, color: rgb('#fff0c0') });
    b.logic(r, 'Start', [['PlaySound', { m_clip: A.el_erwischt, m_volume: S.caught }, 'Receiver'], skala([s], .3, [.45, 1, .45], [.02, 1, .02], 'easeInQuad'), skala(w, .3, [.15, .15, .15], [.4, .35, .4]), ['Wait', { m_seconds: .18 }], ['SetActive', { m_newState: 'Disabled' }, 'Advanced', [l]], ['Wait', { m_seconds: .2 }], skala(w, .35, [.4, .35, .4], [.01, .01, .01], 'easeInQuad'), ['Wait', { m_seconds: .4 }], ['Kill', null, 'Receiver']]); });
  const fleck = await b.prefab('Fleck', 'empty', async r => { b.obj('Fleck', { prop: A.el_fleck, parent: r, mat, col: 'None', shadow: 'Off' }); });
  // Bahn. Kollision über einfache Kästen, die Modelle sind nur Bild
  wuerfel('Ufer', [0, -.5, -U / 2], [W, 1, U], { tint: '#d9e3ea', col: 'Box' }); wuerfel('Eis', [0, -.5, L / 2], [W, 1, L], { mat: eis, col: 'Box' }); wuerfel('Zielflaeche', [0, -.5, L + Z / 2], [W, 1, Z], { tint: '#d9e3ea', col: 'Box' });
  for (const [z, r] of [[15, 0], [45, 180], [75, 0]]) teil('Risse', 'el_eis', [0, .002, z], { rot: [0, r, 0], shadow: 'Off' }); teil('Ziellinie', 'el_ziellinie', [0, .004, L], { shadow: 'Off' }); wuerfel('Startlinie', [0, .01, -.12], [W, .02, .2], { tint: '#5d7386', shadow: 'Off' });
  const lang = U + L + Z, mitte = (L + Z - U) / 2; for (const s of [-1, 1]) { kasten('Wand', [s * (W / 2 + .5), 4, mitte], [1, 9, lang + 2]); for (let i = 0; i < Math.ceil(lang / 8); i++) teil('Kaimauer', 'el_mauer_' + (1 + (i + (s > 0)) % 2), [s * W / 2, 0, -U + 4 + i * 8], { rot: [0, -s * 90, 0] }); wuerfel('Kai', [s * (W / 2 + 21), 1.4, mitte], [40, 3, lang + 60], { tint: '#e4ecf2' }); }
  for (const [z, r] of [[-U, 0], [L + Z, 180]]) { kasten('Wand', [0, 4, z + (r ? .5 : -.5)], [W + 2, 9, 1]); for (const x of [-8, 0, 8]) teil('Kaimauer', 'el_mauer_1', [x, 0, z], { rot: [0, r, 0] }); wuerfel('Kai', [0, 1.4, z + (r ? 21 : -21)], [W + 4, 3, 40], { tint: '#e4ecf2' }); }
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const k = 1 + (i * 3 + (s > 0 ? 2 : 0) + (i >> 2)) % 4, o = { rot: [0, -s * 90, 0] }, p = [s * (W / 2 + 5.5), 2.9, -7 + i * 7.7]; teil('Haus', 'el_haus_' + k, p, o); teil('Fenster', `el_haus_${k}_licht`, p, { ...o, mat: mWarm, shadow: 'Off' }); }
  for (let i = -2; i < 3; i++) { const k = 1 + (i + 2) % 4, p = [i * 7.7, 2.9, L + Z + 9]; teil('Haus', 'el_haus_' + k, p, { rot: [0, 180, 0] }); teil('Fenster', `el_haus_${k}_licht`, p, { rot: [0, 180, 0], mat: mWarm, shadow: 'Off' }); }
  for (const s of [-1, 1]) for (let z = 3; z < L; z += 14) { teil('Laterne', 'el_laterne', [s * (W / 2 + .7), 3.1, z]); teil('Laternenlicht', 'el_laterne_licht', [s * (W / 2 + .7), 3.1, z], { mat: mWarm, shadow: 'Off' }); }
  HINDERNISSE.forEach((h, i) => { const n = h.art === 'boot' || h.art === 'laengs' ? 'el_boot_' + (1 + i % 2) : 'el_' + h.art; teil('Hindernis', n, [h.x, 0, h.z], { rot: [0, h.art === 'laengs' ? 90 : 0, 0] }); kasten('Hindernis Kasten', [h.x, HOEHE / 2, h.z], [h.b, HOEHE, h.t]); });
  // Brücke, Eule, Ampeln, Restzeit. Der Körper schaut immer zu den Läufern, nur der Kopf dreht sich
  const bz = L + 5, E = P.owl.scale; teil('Bruecke', 'el_bruecke', [0, 0, bz]); for (const s of [-1, 1]) kasten('Pfeiler', [s * 7.6, 1.5, bz], [.8, 3, 3.2]);
  const eule = b.obj('Eule', { pos: [0, 7.2, bz - .2], rot: [0, 180, 0], scale: E }); b.obj('Koerper', { prop: A.el_eule_koerper, parent: eule, mat, col: 'None' }); const kopf = b.obj('Kopf', { parent: eule, pos: [0, 2.75, 0] }); b.obj('Kopfmodell', { prop: A.el_eule_kopf, parent: kopf, mat, col: 'None' }); const augen = b.obj('Augen', { prop: A.el_augen, parent: kopf, mat: mAuge, col: 'None', shadow: 'Off', off: true });
  const rot = b.obj('Rot'), gruen = b.obj('Gruen', { off: true }), AX = 6.4, vorn = bz - .5; for (const s of [-1, 1]) { teil('Ampel', 'el_ampel', [s * AX, 7.6, vorn], { rot: [0, 180, 0] }); teil('Balken', 'el_balken', [s * AX, 7.6, vorn], { rot: [0, 180, 0], parent: rot, mat: mRot, shadow: 'Off' }); teil('Pfeil', 'el_pfeil', [s * AX, 7.6, vorn], { rot: [0, 180, 0], parent: gruen, mat: mGruen, shadow: 'Off' }); }
  for (const [g, m2, n] of [[rot, mRot, 'Rot'], [gruen, mGruen, 'Gruen']]) for (const s of [-1, 1]) wuerfel('Leiste ' + n, [s * (W / 2 - .06), n === 'Rot' ? .25 : .55, L / 2], [.1, .2, L], { parent: g, mat: m2, shadow: 'Off' }); // auch an der Höhe zu unterscheiden
  wuerfel('Zeit Rahmen', [0, 6.5, bz - 1.6], [10.4, .9, .1], { tint: '#343844' }); const zeit = wuerfel('Restzeit', [0, 6.5, bz - 1.68], [10, .5, .1], { mat: mWarm, shadow: 'Off' }); b.logic(b.obj('Uhr'), 'RoundStart', [skala([zeit], P.round.durationSeconds, [10, .5, .1], [.01, .5, .1], 'linear')]);
  // Töne ohne Ort, damit sie überall gleich laut sind. Sie hängen am Zustand: an = spielt von vorn, aus = sofort still
  const ton = (n, clip, lautstaerke, o = {}, mehr = {}) => { const g = b.obj(n, { kind: 'audioSource', ...o }); b.set(g, 'ModAudioSource', { audioClip: A[clip], playOnAwake: true, loop: false, volume: lautstaerke, spatialBlend: 0, ...mehr }); return g; };
  const tGruen = ton('Ton Gruen', 'el_gruen', S.green, { off: true }), tRot = ton('Ton Rot', 'el_rot', S.red, { off: true }), tKlick = ton('Ton Klick', 'el_klick', S.click, { off: true }); ton('Wind', 'el_wind', S.wind, {}, { loop: true });
  // Zonen, alle flach (Kamera, siehe lib/rotlicht-takt.mjs). Beim Laden an, damit sie auf jedem Rechner gleich angemeldet sind
  const oben = P.grid.top, unten = P.grid.bottom, flach = (n, von, bis, slots, props) => b.zone(n, { pos: [0, (oben + unten) / 2, (von + bis) / 2], size: [W, oben - unten, bis - von] }, slots, props), G = P.score;
  const gitter = b.obj('Gitter'); if (!ohneGitter) for (const s of streifen(P)) b.zone(s.name, { parent: gitter, pos: s.pos, size: s.size }, { Exit: [['Kill', null, 'Source']] });
  // Bei Rot zieht die Schwerkraft so stark, dass niemand über die flachen Streifen hinauskommt. Sonst könnte man kurz vor dem Gitter abspringen und fast eine halbe Sekunde ungesehen fliegen (Messung 30.12.2026: Bot George, 2,6 m)
  const schwer = g => ['ModifyPlayer', { m_playerActionType: 'Gravity', m_gravity: v3(0, -9.81 * g / P.player.gravity, 0) }, 'Source'];
  // Diese zwei sind hoch und reichen über die ganze Bahn: Alle stehen immer darin, also trifft kein Kamerastrahl sie von außen, und Springen löst kein zweites Betreten aus (sonst läge je Sprung ein herrenloser Gegenstand herum)
  const ganz = (n, slots) => b.zone(n, { pos: [0, 2.9, mitte], size: [W, 6.2, lang] }, slots), zu = ganz('Schubsen gesperrt', { Enter: [['GiveMinigameItem', { m_item: sperre }, 'Source'], schwer(P.player.gravityRed)] }), auf = ganz('Schubsen frei', { Enter: [['DropMinigameItem', { m_itemSlot: 'RightHand' }, 'Source'], schwer(P.player.gravity)] });
  for (let i = 1; i <= G.lines; i++) flach('Linie ' + i, i * L / (G.lines + 1), L, { Enter: [['ChangeScore', { m_operation: 'Add', m_value: G.pointsPerLine }, 'Source']] }, { OneUsePerPlayer: true });
  // Ziel erst nach P.track.goalGap hinter dem letzten Streifen: Wer gewertet wird, hat das Gitter mit dem ganzen Körper (Radius 0,4 m) verlassen
  flach('Ziel', L + P.track.goalGap, L + Z, { Enter: [['SetPlacement', null, 'Source'], ['PlaySound', { m_clip: A.el_ziel, m_volume: S.goal }, 'Source'], ['SpawnEffect', { m_effectType: 'Confetti' }, 'Source']] }, { OneUsePerPlayer: true });
  b.logic(b.obj('Zonen aus beim Laden'), 'Start', [['SetActive', { m_newState: 'Disabled' }, 'Advanced', [gitter, auf]]]);
  b.logic(b.obj('Taktgeber'), 'RoundStart', takt(P, { gitter: [gitter, augen, tKlick], rot: [rot, tRot, zu], gruen: [gruen, tGruen, auf], kopf }));
  // Start, Wege der Bots, Regeln
  b.spawns(STARTS.map(([x, z]) => ({ pos: [x, .05, z] }))); const { N, K } = wege(L, L + 8), ids = N.map(([x, z], i) => { const g = b.obj('Wegpunkt', { pos: [x, .5, z] }); b.comp(g, 'ModAINavigation', i === N.length - 1 ? { IsAIGoal: true } : undefined); return g; }); ids.forEach((g, i) => b.set(g, 'ModAINavigation', { ConnectedNodes: K[i].map(j => ids[j]) }));
  b.player('onDeathTrigger', [['SpawnPrefab', { m_prefabs: [blitz], m_targetPositionOffset: v3(0, -.87, 0) }, 'Receiver'], ['SpawnPrefab', { m_prefabs: [fleck], m_targetPositionOffset: v3(0, -.87, 0) }, 'Receiver'], ['ShowMessage', { m_messageTarget: 'Target', m_message: T.caught, m_duration: 1.2 }, 'Receiver']]);
  b.player('weaponHitTrigger', [['ChangeVelocity', { m_operation: 'Set', m_space: 'Local', m_localTarget: 'Source', m_velocityDir: 'Forward', m_speed: P.push.speed }, 'Receiver'], ['PlaySound', { m_clip: A.el_stoss, m_volume: S.push }, 'Receiver']], { m_hitType: 'Melee' });
  b.settings('minigameSettings', { NumberOfRounds: 1, EndConditions: 'Timer, FinishMinigame', PlacementCondition: 'FinishOrder', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: P.round.durationSeconds }); figur(b, true);
  // Eigenes Winterlicht: Der Nebel der Vorgabe „Winter“ verschluckt die Eule vom Start aus
  b.settings('lighting', { preset: 'Custom' }); b.settings('lighting', { stars: false, topColor: rgb('#6f8fe0'), horizonColor: rgb('#dce8f6'), groundColor: rgb('#dfe8f0'), haloColor: rgb('#fff4dc'), haloExponent: 20, haloStrength: .4, globalLightEnabled: true, ambientMode: 'Color', fog: true }); b.settings('lighting', { globalLightRotation: v3(48, 32, 0), globalLightColor: rgb('#fff3e2'), globalLightIntensity: 1, ambientSkyColor: rgb('#8f9bb4'), fogColor: rgb('#dce8f6'), fogMode: 'Linear' }); b.settings('lighting', { fogStartDistance: P.fog.start, fogEndDistance: P.fog.end });
  b.settings('music', { MusicVolume: 0 }); // Musik gibt es nur bei Grün, sie kommt aus dem Ton Gruen
  b.settings('details', { description: T.description });
  if (!trocken && !ohneGitter) await b.preview('vorschau_eulenblick', [[-3.2, 2.2, 74], [1.2, 6.8, 95]], T.title, T.subtitle, '#ffd23f', () => { b.obj('Foto', { prop: A.el_augen, pos: [0, 7.2 + 2.75 * E, bz - .2], rot: [0, 180, 0], scale: E, mat: mAuge, col: 'None' }); });
}
// Prüfstand für Bauschritt 1
async function pruefstand(b) {
  const { length: L, width: W, bank: U, goal: Z } = P.track, wuerfel = (n, pos, scale, tint, o = {}) => b.obj(n, { prop: PROPS.cube, pos, scale, tint, ...o });
  wuerfel('Ufer', [0, -.5, -U / 2], [W, 1, U], '#8a7a66'); wuerfel('Eis', [0, -.5, L / 2], [W, 1, L], '#bfe6f2'); wuerfel('Zielflaeche', [0, -.5, L + Z / 2], [W, 1, Z], '#8a7a66');
  for (const s of [-1, 1]) wuerfel('Mauer', [s * (W / 2 + .5), 1, (L + Z - U) / 2], [1, 4, L + Z + U], '#6b5a50'); for (const z of [-U - .5, L + Z + .5]) wuerfel('Mauer', [0, 1, z], [W + 2, 4, 1], '#6b5a50');
  // Zeichen für Rot und Grün: Tafel am Ziel und Leisten am Rand
  const zeichen = (n, farbe, x) => { const g = b.obj(n); wuerfel(n + ' Tafel', [x, 7, L + Z - 1], [6, 4, .5], farbe, { parent: g, col: 'None' }); for (const s of [-1, 1]) wuerfel(n + ' Leiste', [s * (W / 2 - .1), .4, L / 2], [.2, .3, L], farbe, { parent: g, col: 'None' }); return g; };
  const gruen = zeichen('Gruen', '#22c55e', -4), rot = zeichen('Rot', '#e11d2e', 4);
  // Streifengitter. Bleibt beim Laden an und geht mit „Start“ aus: Eine Zone bekommt ihre Netznummer erst, wenn sie zum ersten Mal aktiv ist (ModTrigger.SetupComponents).
  // Folge: „Start“ kommt rund 3 s nach dem Einsetzen der Figuren. Wer auf dem Eis eingesetzt wird (nur die Steher hier), stirbt einmal vor Rundenstart. Die Auswertung zählt erst ab Rundenstart.
  const gitter = b.obj('Gitter'); for (const s of streifen(P)) b.zone(s.name, { parent: gitter, pos: s.pos, size: s.size }, { Exit: [['Kill', null, 'Source']] });
  const aus = b.obj('Gitter aus beim Laden'); b.logic(aus, 'Start', [['SetActive', { m_newState: 'Disabled' }, 'Advanced', [gitter]]]);
  b.logic(b.obj('Taktgeber'), 'RoundStart', takt(P, { gitter, rot: [rot], gruen: [gruen] }));
  // Ungerade Spieler laufen ohne Pause, gerade stehen in einer 1 m engen Box. Lage so, dass der Rand der Figur nie auf einer Streifengrenze liegt
  const start = Array.from({ length: 8 }, (_, i) => { const n = i >> 1; if (i % 2 === 0) return { pos: [[-6, 6, -4, 4][n], .05, -3] }; const x = [-1.25, 1.25, -2.75, 2.75][n], z = 10.25;
    for (const s of [-1, 1]) { wuerfel('Box', [x + s * .55, .75, z], [.1, 1.5, 1.2], '#445566'); wuerfel('Box', [x, .75, z + s * .55], [1, 1.5, .1], '#445566'); } return { pos: [x, .05, z] }; }); b.spawns(start);
  const punkt = (x, z, ziel) => { const g = b.obj(ziel ? 'Zielpunkt' : 'Wegpunkt', { pos: [x, .5, z] }); b.comp(g, 'ModAINavigation', ziel ? { IsAIGoal: true } : undefined); return g; };
  const ende = punkt(0, L + Z / 2, true), an = []; for (const x of [-6, 6, -4, 4]) { const r = [-2, 20, 40, 60, 80].map(z => punkt(x, z)); r.forEach((g, i) => b.set(g, 'ModAINavigation', { ConnectedNodes: [r[i - 1], r[i + 1] || ende].filter(Boolean) })); an.push(r.at(-1)); } b.set(ende, 'ModAINavigation', { ConnectedNodes: an });
  b.settings('minigameSettings', { NumberOfRounds: 1, EndConditions: 'Timer', PlacementCondition: 'MostPoints', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: P.round.durationSeconds });
  figur(b, false);
  b.settings('details', { description: 'Prüfstand für Eulenblick: Bei Grün laufen, bei Rot stehen. Nicht zum Spielen gedacht.' });
}
const m = await connect(), t0 = Date.now();
try {
  const b = await new Builder(m).open(test ? P.testName : punkte ? P.modName + '_Punkte' : P.modName); await (test ? pruefstand(b) : spiel(b, punkte));
  const v = await b.finish(); console.log(b.name, 'gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 700));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
