// Baut MCP_Letzte_Kugel (Vorbild „One in the Chamber“) aus chamber.params.json: node chamber.mjs [test] [ohnemesser]
// "test": Prüfstand MCP_Letzte_Kugel_Test, leere Fläche ohne Deckung. TROCKEN=1: nur prüfen, ohne Spiel (tools/chamber-trocken.mjs)
import fs from 'node:fs'; import { Builder, PROPS, rgb } from './lib/build.mjs'; import { GRUNDRISS, rects, wegpunkte, einstiege } from './lib/chamber-arena.mjs';
const trocken = !!process.env.TROCKEN, { connect } = await import(trocken ? './tools/chamber-trocken.mjs' : './lib/pmcp.mjs');
const P = JSON.parse(fs.readFileSync(new URL('./chamber.params.json', import.meta.url))), test = process.argv.includes('test'), messer = P.knife && !process.argv.includes('ohnemesser'); const V = a => ({ x: a[0], y: a[1], z: a[2] });
const m = await connect(), t0 = Date.now();
try {
  const b = await new Builder(m).open(test ? P.testName : P.modName), F = ['rot', 'gelb', 'blau', 'gruen'];
  await b.import('oc_palette', 'oc_pistole', 'oc_messer', 'oc_saeule', 'oc_boden', 'oc_mauer', 'oc_kugel', 'oc_aufklaerer', ...(test ? [] : [...F.flatMap(f => ['oc_container_' + f, 'oc_halb_' + f]), 'oc_zaun', 'oc_mast', 'oc_mast_licht', 'oc_kran', 'oc_stapel']));
  const mat = await b.material('oc_palette', { _MainTex: b.assets.oc_palette, _Glossiness: .08, _Metallic: 0 }), licht = await b.material('oc_licht', { _Color: rgb('#ffecbe'), Emission: true, _EmissionColor: { r: 1.5, g: 1.3, b: .9 }, _Glossiness: 0 });
  const strahl = await b.material('oc_strahl', { _Color: { r: 1, g: .55, b: .15, a: .3 }, _Mode: 'Transparent', Emission: true, _EmissionColor: { r: .7, g: .32, b: .05 }, _Glossiness: 0 });
  // Gegenstände. Abhängige Felder nacheinander setzen, CanBeDropped zuletzt aus: sonst wirft man die Kugel versehentlich weg
  const ding = async (name, modell, werte, mehr = {}, gross = 1) => { const look = await b.prefab(name + '_Modell', 'empty', async r => { b.obj(name, { prop: b.assets[modell], parent: r, col: 'None', mat, scale: gross }); });
    return b.prefab(name, 'item', async r => { b.set(r, 'ModItem', werte); b.set(r, 'ModItem', { ItemPrefab: look, CanBeDropped: true, UniquePickup: true, DropOnDeath: true, ...mehr }); b.set(r, 'ModItem', { DisappearWhenDropped: true, ...(mehr.HasLimitedUses ? { DropAfterUses: 1 } : {}) }); b.set(r, 'ModItem', { CanBeDropped: false }); }); };
  // Pistole in der Hand = eine Kugel. Nach dem Schuss verschwindet sie, dann ist die Hand frei zum Zuschlagen
  const gun = await ding('Pistole', 'oc_pistole', { ItemType: 'Weapon', WeaponType: 'Gun' }, { ItemSlot: 'RightHand', Cooldown: P.gun.cooldownSeconds, HasLimitedUses: true, HeldPositionOffset: V(P.gun.heldPosition), HeldRotationOffset: V(P.gun.heldRotation) }, P.gun.scale);
  const knife = messer && await ding('Messer', 'oc_messer', { ItemType: 'Carried' }, { ItemSlot: 'LeftHand' }); // nur Zierde
  // Aufklärer: Eine Zone über dem ganzen Hof entsteht kurz und setzt über jeden Lebenden eine Lichtsäule. Nicht über tickTrigger: der steht still, solange jemand tot ist
  let scan; if (P.scan.everySeconds > 0) {
    const pillar = await b.prefab('Lichtsaeule', 'empty', async r => { const s = b.obj('Saeule', { prop: b.assets.oc_saeule, parent: r, pos: [0, P.scan.startHeight, 0], scale: [.5, 1, .5], mat: strahl, col: 'None', shadow: 'Off' });
      b.logic(r, 'Start', [['Wait', { m_seconds: P.scan.showSeconds }], ['PlayTweenAnimation', { m_tweenType: 'LocalScale', m_easeType: 'easeInQuad', m_time: .25, m_startValueType: 'Current', m_endValueType: 'Specific', m_endValue: { x: .03, y: 1, z: .03 } }, 'Advanced', [s]], ['Wait', { m_seconds: .27 }], ['Kill', null, 'Receiver']]); });
    const zone = await b.prefab('Aufklaerer', 'trigger', async r => { b.set(r, 'ModTrigger', { Size: { x: 24, y: 6, z: 24 }, TriggerOnEnter: true }); b.set(r, 'ModTrigger', { OneUsePerPlayer: true }); b.act({ guid: r, component: 'ModTrigger', trigger: 'OnEnterActions' }, 'SpawnPrefab', { m_prefabs: [pillar] }, 'Source');
      b.logic(r, 'Start', [['PlaySound', { m_clip: b.assets.oc_aufklaerer, m_volume: P.volumes.scan }, 'Receiver'], ['Wait', { m_seconds: .3 }], ['Kill', null, 'Receiver']]); });
    scan = await b.prefab('Aufklaerer_Takt', 'empty', async r => { b.logic(r, 'Timer', [['SpawnPrefab', { m_prefabs: [zone], m_targetPositionOffset: { x: 0, y: 2, z: 0 } }, 'Receiver']], { m_interval: P.scan.everySeconds }); b.logic(r, 'RoundEnd', [['Kill', null, 'Receiver']], null, 1); });
    b.logic(b.obj('Rundenlogik'), 'RoundStart', [['SpawnPrefab', { m_prefabs: [scan] }, 'Receiver']]);
  }
  // Hof: Boden, Mauer, Container. Kollision als Quader, die Modelle füllen ihn genau aus
  const teil = (n, prop, pos, rot = 0, col = 'Box', mt = mat) => b.obj(n, { prop: b.assets[prop], pos, rot: [0, rot, 0], mat: mt, col });
  const plan = test ? [] : GRUNDRISS, R = rects(plan), ecke = o => F[o.z > 0 ? (o.x < 0 ? 0 : 1) : (o.x < 0 ? 2 : 3)]; teil('Boden', 'oc_boden', [0, 0, 0]);
  for (const [r, f] of [[0, s => [s, 0, 12]], [90, s => [12, 0, s]], [180, s => [s, 0, -12]], [270, s => [-12, 0, s]]]) for (const s of [-9, -3, 3, 9]) teil('Mauer', 'oc_mauer', f(s), r);
  for (const o of plan) { const c = ecke(o), n = o.art === 'zaun' ? 'oc_zaun' : `oc_${o.art}_${c}`; teil(o.art === 'zaun' ? 'Zaun' : 'Container ' + c, n, [o.x, 0, o.z], (o.r || 0) + (o.gegen ? 180 : 0)); if (o.art === 'halb' && !(Math.abs(o.x) === 10.5 && Math.abs(o.z) === 4)) teil('Container oben', n, [o.x, 2.6, o.z], (o.r || 0), 'None'); }
  if (!test) {
    for (const [x, z, r] of [[-6, 12.6, 180], [7.5, 12.6, 180], [6, -12.6, 0], [-7.5, -12.6, 0], [12.6, 0, 270], [-12.6, 0, 90]]) { teil('Mast', 'oc_mast', [x, 0, z], r, 'None'); teil('Mast Licht', 'oc_mast_licht', [x, 0, z], r, 'None', licht); const a = r * Math.PI / 180, l = b.obj('Licht', { kind: 'pointLight', pos: [x + Math.sin(a) * 2.2, 5.8, z + Math.cos(a) * 2.2] }); b.set(l, 'ModLight', { range: 15, intensity: 1.5, color: rgb(x * z ? '#ffd9a0' : '#cfe0ff') }); }
    for (const [x, z, r] of [[0, 27, 0], [0, -27, 180], [27, 0, 90], [-27, 0, 270]]) teil('Horizont', 'oc_stapel', [x, 0, z], r, 'None'); teil('Kran', 'oc_kran', [-8, 0, 42], 12, 'None'); teil('Kran', 'oc_kran', [38, 0, -14], 80, 'None');
    b.obj('Umland', { prop: PROPS.cube, pos: [0, -.9, 0], scale: [160, 1, 160], tint: '#23252e', col: 'None' });
  }
  // Wegpunkte der Bots, danach die Verbindungen
  const { N, K } = wegpunkte(R), ids = N.map(([x, z]) => { const g = b.obj('Wegpunkt', { pos: [x, .5, z] }); b.comp(g, 'ModAINavigation'); return g; }); ids.forEach((g, i) => b.set(g, 'ModAINavigation', { ConnectedNodes: K[i].map(j => ids[j]) }));
  // Startplätze: acht feste zum Rundenstart, zwölf für den Wiedereinstieg, keiner mit Blick in den Mittelgang
  const E = test ? Array.from({ length: 12 }, (_, i) => { const a = i * 150 * Math.PI / 180; return { x: 9 * Math.sin(a), z: 9 * Math.cos(a), r: i * 150 + 180 }; }) : einstiege(R), at = e => ({ pos: [e.x, .05, e.z], rot: [0, e.r % 360, 0] });
  b.spawns(E.slice(0, 8).map(at), { SpawnUsageType: 'InitialSpawn' }); for (const e of E) { const g = b.obj('Wiedereinstieg', { kind: 'playerSpawn', ...at(e) }); b.set(g, 'ModPlayerSpawn', { SpawnShape: 'Point', SpawnUsageType: 'Respawn', Advanced: true }); }
  // Regeln. Das Messer kommt vor der Pistole, damit die Pistole der zuletzt genommene Gegenstand ist
  const give = i => ['GiveMinigameItem', { m_item: i }, 'Receiver'], kit = [...(knife ? [give(knife)] : []), give(gun)];
  b.player('onFirstSpawnTrigger', kit);
  b.player('onRespawnTrigger', [['DropMinigameItem', { m_itemSlot: 'RightHand' }, 'Receiver'], ['Wait', { m_seconds: .1 }], ...kit]); // erst ablegen: Bei gleichzeitigem Tod hat auch der Tote noch eine Pistole bekommen
  // Source = wer getötet hat, bei Schuss und Schlag. Punkte vor dem Warten. Die neue Kugel erst danach: vorher hält der Schütze die leere Pistole noch, und die neue bliebe am Boden liegen
  b.player('onDeathTrigger', [['ChangeScore', { m_operation: 'Add', m_value: P.round.pointsPerKill }, 'Source'], ...(P.confetti ? [['SpawnEffect', { m_effectType: 'Confetti' }, 'Receiver']] : []), ['Wait', { m_seconds: P.gun.refillSeconds }], ['GiveMinigameItem', { m_item: gun }, 'Source'], ['PlaySound', { m_clip: b.assets.oc_kugel, m_volume: P.volumes.refill }, 'Source'], ['ShowMessage', { m_messageTarget: 'Target', m_message: P.message.text, m_duration: P.message.seconds }, 'Source']]);
  b.settings('minigameSettings', { NumberOfRounds: P.round.rounds, EndConditions: 'Timer, ObtainPoints', PlacementCondition: 'MostPoints', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: P.round.durationSeconds, PointsToWin: P.round.pointsToWin });
  b.settings('playerSettings', { ChosenPlayerType: P.camera, movementSpeed: P.player.speed, canJump: P.player.jump, canPunch: true, respawnEnabled: true, useHealth: false }); b.settings('playerSettings', { punchDamage: 1, punchStunsTarget: false, punchRechargeSpeed: P.punch.pauseSeconds, respawnTime: P.respawn.seconds, respawnInvulnerableTime: P.respawn.invulnerableSeconds });
  if (P.camera !== 'ThirdPerson') b.settings('playerSettings', { topDownCameraMode: 'Static', topDownCameraDistance: 26, topDownCameraViewAngle: 65 });
  b.settings('lighting', { preset: 'Custom' }); b.settings('lighting', { stars: true, topColor: rgb('#070b1c'), horizonColor: rgb('#24304f'), groundColor: rgb('#10131f'), haloColor: rgb('#8fa4d8'), haloExponent: 10, haloStrength: .5, globalLightEnabled: true, ambientMode: 'Color', fog: false }); b.settings('lighting', { globalLightRotation: V([52, -35, 0]), globalLightColor: rgb('#a9bcf0'), globalLightIntensity: .45, globalLightShadows: 'Soft', ambientSkyColor: rgb('#5a6484') });
  b.settings('music', { Music: await b.find('Action Music Loop', '', 'AudioClip'), MusicVolume: P.volumes.music });
  b.settings('details', { description: `Letzte Kugel: Alle haben genau eine Kugel. Jeder Treffer tötet.\nTriffst du, gibt es ${P.round.pointsPerKill} Punkte und eine neue Kugel. Schießt du daneben, bleibt dir nur die Faust: Auch ein Schlag tötet und bringt die Kugel zurück.\nWer eine Pistole in der Hand hat, hat eine Kugel. Schießen und Schlagen: Taste „Item benutzen“.\n${P.scan.everySeconds > 0 ? `Alle ${P.scan.everySeconds} s verrät eine Lichtsäule, wo alle stecken. ` : ''}Wer zuerst ${P.round.pointsToWin} Punkte hat oder nach ${P.round.durationSeconds} s vorn liegt, gewinnt.` });
  if (!test && !trocken) await b.preview('vorschau_letzte_kugel', [[-9.6, 1.9, .3], [2, 1.3, -.2]], 'LETZTE KUGEL', 'Ein Schuss. Daneben? Dann die Faust.', '#ffb43a', () => { b.obj('Foto', { prop: b.assets.oc_pistole, pos: [-8.3, 1.5, -.15], rot: [-8, 78, 0], scale: 2.4, mat, col: 'None' }); b.obj('Foto', { prop: b.assets.oc_saeule, pos: [4, 0, .4], scale: [.5, 1, .5], mat: strahl, col: 'None' }); });
  const v = await b.finish(); console.log(b.name, 'gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 700));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
