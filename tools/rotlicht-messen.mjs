// Messen, das Spiel muss mit offenem Mod-Editor laufen: node tools/rotlicht-messen.mjs [bots=4] [bildordner] [test|spiel|punkte]
// test = Prüfstand (Vorgabe). spiel = das fertige Spiel, alle Bots laufen und müssen bei Rot erwischt werden. punkte = Fassung ohne Gitter, prüft Zieleinlauf und Punkte
// Startet ein Testspiel nur mit Bots, sammelt eine Runde lang Ereignisse und Orte und prüft die Regeln aus Bauschritt 1. Rohdaten: messung.json im Bildordner
import { connect } from '../lib/pmcp.mjs'; import { auswerten, punkteRegeln, PLAETZE, PLAETZE_KOPF } from '../lib/rotlicht-takt.mjs'; import fs from 'node:fs'; import path from 'node:path';
const P = JSON.parse(fs.readFileSync(new URL('../rotlicht.params.json', import.meta.url))), bots = +(process.argv[2] || 4), ordner = process.argv[3], art = process.argv[4] || 'test', MOD = { test: P.testName, spiel: P.modName, punkte: P.modName + '_Punkte' }[art]; if (!MOD) throw new Error('Unbekannte Art: ' + art); if (ordner) fs.mkdirSync(ordner, { recursive: true });
const sleep = s => new Promise(r => setTimeout(r, s * 1000)), m = await connect(), ereignisse = [], proben = []; let since = 0, verloren = false, gestartet = false;
const holen = async () => { try { const e = await m.call('get_playtest_events', { sinceId: since, max: 500 }); if (ereignisse.length && e.dropped) verloren = true; since = e.nextId; ereignisse.push(...e.entries); } catch {} };
try {
  const s0 = await m.call('get_status'); if (s0.playMode || s0.playtest?.running) throw new Error('Es läuft schon ein Testspiel, bitte erst beenden'); if (s0.modName !== MOD) throw new Error(`Offen ist ${s0.modName}, gebraucht wird ${MOD}. Erst bauen: node rotlicht.mjs ${art === 'spiel' ? '' : art}`);
  since = s0.playtest?.lastEventId || 0; await m.call('start_playtest', { players: bots, aiOnly: true }); gestartet = true; const t0 = Date.now(); let lief = false, letzte = 0, bild = 0;
  while (Date.now() - t0 < (P.round.durationSeconds + 45) * 1000) {
    const t = Date.now(); let s; try { s = await m.call('get_playtest_state'); } catch {} const st = s?.minigame?.state;
    if (st === 'Playing') { lief = true; proben.push({ t: (t + Date.now()) / 2, p: s.players.map(p => ({ name: p.name, i: p.index, x: p.position.x, y: p.position.y, z: p.position.z, alive: p.alive, score: p.score })) }); } else if (lief) break;
    if (t - letzte > 1000) { letzte = t; await holen(); } if (ordner && lief && bild < 3 && t - t0 > 15000 + bild * 5000) { const r = await m.call('screenshot', { maxWidth: 1400 }); fs.writeFileSync(path.join(ordner, `rotlicht-${++bild}.png`), r.image); } await sleep(.12);
  }
  await holen(); if (ordner) fs.writeFileSync(path.join(ordner, 'messung.json'), JSON.stringify({ ereignisse, proben }));
  const steher = art !== 'test' ? [] : [...new Map(proben.flatMap(q => q.p).map(x => [x.i, x.name]))].filter(([i]) => i % 2 === 1).map(([, n]) => n), A = art === 'punkte' ? { regeln: punkteRegeln({ ereignisse, proben }, P) } : auswerten({ ereignisse, proben, steher, tempo: P.player.speed, plaetze: art === 'spiel' ? PLAETZE_KOPF : PLAETZE }), e = { regeln: A.regeln, ok: A.regeln.every(r => r[1]) };
  for (const [n, ok, w] of e.regeln) console.log(ok ? 'ok    ' : 'FEHLER', n + ':', w); for (const h of A.hinweise ?? []) console.log('Hinweis:', h); if (verloren) console.log('Hinweis: Ereignisse sind verloren gegangen, Ergebnis unsicher');
  const l = await m.call('get_log', { max: 200 }); const f = l.entries.filter(x => /error|exception/i.test(x.level)); console.log('Fehler im Log (letzte 200 Zeilen):', f.length); for (const x of f.slice(0, 5)) console.log('  ', x.message.slice(0, 250)); process.exitCode = e.ok ? 0 : 1;
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { if (gestartet) try { await m.call('stop_playtest'); } catch {} m.close(); }
