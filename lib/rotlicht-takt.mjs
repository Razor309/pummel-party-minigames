// Rechenteil von „Eulenblick“ ohne Spiel: Streifengitter und Taktliste. Benutzt vom Generator, von der Prüfung und vom Messprogramm.
import { rnd } from './build.mjs';
// Quer- und Längsstreifen über der Eisfläche (z = 0 bis length, x = -width/2 bis width/2).
// Bewusst flach (Oberkante grid.top): Die Schulterkamera wirft einen Strahl aus Bauchhöhe und trifft auch unsichtbare Zonen. Hohe Streifen zögen sie bei jedem Rot an den Kopf.
// Wer höher als grid.top ist, wird nicht erfasst. Deshalb hält das Spiel bei Rot alle mit starker Schwerkraft am Boden (player.gravityRed). Im Prüfstand fehlt das: Dort wird erwischt, wer bei Rot springt.
export function streifen(P) {
  const { length: L, width: W } = P.track, { stripe: s, top, bottom } = P.grid, y = (top + bottom) / 2, h = top - bottom, r = [];
  for (let i = 0; i < Math.round(L / s); i++) r.push({ name: 'Q' + i, pos: [0, y, (i + .5) * s], size: [W, h, s] });
  for (let i = 0; i < Math.round(W / s); i++) r.push({ name: 'L' + i, pos: [(i + .5) * s - W / 2, y, L / 2], size: [s, h, L] });
  return r;
}
// Taktliste. Plätze im Umlauf: 0 Gitter und Rot aus, 1 Grün an, 2 Grünphase, 3 Rot an, 4 Grün aus, 5 Nachfrist, 6 Gitter an, 7 Rest der Rotphase
export const JE_UMLAUF = 8, GITTER_AN = 6, GITTER_AUS = 0, ROT_AN = 3;
export const PLAETZE = { je: JE_UMLAUF, an: GITTER_AN, aus: GITTER_AUS, rot: ROT_AN }, PLAETZE_KOPF = { je: 10, an: 8, aus: 0, rot: 4 }; // mit Kopfdrehung kommen zwei Plätze dazu: 2 Kopf weg, 6 Kopf her
export function takt(P, { gitter, rot, gruen, kopf }) {
  const F = P.phases, G = [].concat(gitter), an = z => ['SetActive', { m_newState: 'Enabled' }, 'Advanced', z], aus = z => ['SetActive', { m_newState: 'Disabled' }, 'Advanced', z], l = [];
  const w = y => ({ x: 0, y, z: 0 }), dreh = (a, b) => kopf ? [['PlayTweenAnimation', { m_tweenType: 'LocalRotation', m_easeType: 'easeOutCubic', m_time: F.headTurn, m_startValueType: 'Specific', m_startValue: w(a), m_endValueType: 'Specific', m_endValue: w(b) }, 'Advanced', [kopf]]] : [];
  for (let i = 0; i < F.cycles; i++) l.push(aus([...G, ...rot]), an(gruen), ...dreh(0, 180), ['Wait', { m_seconds: rnd(F.greenMin, F.greenMax) }], an(rot), aus(gruen), ...dreh(180, 360), ['Wait', { m_seconds: F.grace }], an(G), ['Wait', { m_seconds: rnd(+(F.redMin - F.grace).toFixed(3), +(F.redMax - F.grace).toFixed(3)) }]);
  return [...l, aus(G)];
}
// Wertet einen Lauf aus. ereignisse: get_playtest_events, proben: [{ t, p: [{ name, z, alive }] }] (t in ms, UTC), steher: Namen
export function auswerten({ ereignisse, proben, steher, tempo, grenze = .15, plaetze = PLAETZE }) {
  const ms = e => Date.parse(e.time), G = ereignisse.filter(e => e.type === 'action_executed' && e.action === 'SetActive');
  const start = ereignisse.find(e => e.type === 'trigger_fired' && e.object === 'Taktgeber'), seed = start?.seed, T = G.filter(e => seed === undefined || e.seed === seed);
  const an = T.filter(e => e.index % plaetze.je === plaetze.an).map(ms), aus = T.filter(e => e.index % plaetze.je === plaetze.aus).map(ms).slice(1), ende = Math.max(0, ...ereignisse.filter(e => /round_ended|minigame_finished|playtest_ended/.test(e.type)).map(ms)) || Infinity;
  const fenster = an.map(a => ({ a, b: Math.min(aus.find(x => x > a) ?? ende, ende) })), alle = ereignisse.filter(e => e.type === 'player_died').map(e => ({ t: ms(e), n: e.name })), tode = alle.filter(d => !start || d.t >= ms(start)), vorher = alle.length - tode.length; // vor Rundenstart ist das Gitter noch an: „Start“ feuert erst rund 3 s nach dem Einsetzen der Figuren
  const namen = [...new Set(proben.flatMap(q => q.p.map(x => x.name)))], laeufer = namen.filter(n => !steher.includes(n));
  // Ort und wirkliches Tempo beim Einschalten, aus den Proben davor. Wer langsamer als halb läuft (Bots schleichen manchmal am Start), zählt extra: Er fällt erst an der nächsten Streifengrenze auf
  const beim = (n, t) => { const q = proben.filter(q => q.t <= t && t - q.t < 700).slice(-3).map(q => ({ t: q.t, ...q.p.find(x => x.name === n) })); if (q.length < 2 || q.some(x => !x.alive)) return null; const a = q[0], b = q.at(-1), v = (b.z - a.z) / (b.t - a.t) * 1000; return { z: b.z + v * (t - b.t) / 1000, v }; };
  const gehen = []; let langsam = 0; for (const f of fenster) for (const n of laeufer) { const x = beim(n, f.a); if (!x || x.z < 1 && x.v >= tempo / 2 || f.b - f.a < 500) continue; if (x.v < tempo / 2) { if (x.z > .4) langsam++; continue; } const d = tode.find(d => d.n === n && d.t >= f.a - 20 && d.t <= f.b); gehen.push({ n, dt: d ? (d.t - f.a) / 1000 : null }); }
  const stehen = fenster.filter(f => f.b - f.a >= 500).length * steher.length, stehtot = tode.filter(d => steher.includes(d.n)).length, falsch = tode.filter(d => !fenster.some(f => d.t >= f.a - 50 && d.t <= f.b + 50));
  const weg = steher.map(n => { const z = proben.flatMap(q => q.p.filter(x => x.name === n && x.alive).map(x => x.z)).slice(8); return z.length ? Math.max(...z) - Math.min(...z) : 0; }), dts = gehen.map(g => g.dt).filter(x => x !== null);
  const R = [['Rotphasen mit Gitter', fenster.length >= 10, fenster.length + ' (mindestens 10)'],
    ['Stehenbleiben: nie erwischt', !steher.length || stehen >= 10 && !stehtot, `${stehtot} Tode in ${stehen} Fällen, größte Verschiebung ${Math.max(0, ...weg).toFixed(2)} m`],
    ['Weitergehen: immer erwischt', gehen.length >= 10 && dts.length === gehen.length, `${dts.length} von ${gehen.length}`],
    [`erwischt nach höchstens ${grenze} s`, dts.length > 0 && Math.max(...dts) <= grenze, dts.length ? `im Mittel ${(dts.reduce((a, b) => a + b, 0) / dts.length).toFixed(3)} s, höchstens ${Math.max(...dts).toFixed(3)} s = ${(Math.max(...dts) * tempo).toFixed(2)} m` : 'keine Messung'],
    ['Gitter aus: niemand erwischt', fenster.length > 0 && !falsch.length, falsch.length + ' Tode außerhalb der Rotphasen' + (falsch.length ? ': ' + falsch.map(f => f.n).join(', ') : '')]];
  return { regeln: R, ok: R.every(r => r[1]), hinweise: [`${vorher} Tode vor Rundenstart und ${langsam} Fälle mit langsamen Läufern nicht gewertet`] };
}
// Prüft den Punktestand eines Laufs ohne Gitter. Zählt aus den Ereignissen, weil die letzten Punkte erst nach der letzten Ortsprobe kommen können
export function punkteRegeln({ ereignisse, proben }, P) {
  const namen = [...new Set(proben.flatMap(q => q.p.map(x => x.name)))], S = ereignisse.filter(e => e.type === 'score_changed'), voll = P.score.lines * P.score.pointsPerLine, n = namen.length;
  const platz = S.filter(e => /SetPlacement/.test(e.cause) && e.delta >= 100), ende = Object.fromEntries(namen.map(x => [x, S.filter(e => e.name === x).at(-1)?.new ?? 0])), da = platz.map(e => e.name), rest = namen.filter(x => !da.includes(x));
  return [['mindestens zwei Figuren im Ziel', da.length >= 2, `${da.length} von ${n}`], ['Platzpunkte fallen je Rang um 100', da.length > 0 && platz.every((e, i) => e.delta === 100 * (n - i)), platz.map(e => `${e.name} ${e.delta}`).join(', ')],
    ['Endstand im Ziel = Platz + alle Zwischenlinien', da.length > 0 && platz.every((e, i) => ende[e.name] === 100 * (n - i) + voll), da.map(x => ende[x]).join(', ')], ['nicht angekommen: höchstens die Zwischenlinien', rest.every(x => ende[x] <= voll), rest.map(x => ende[x]).join(', ') || 'alle angekommen']];
}
