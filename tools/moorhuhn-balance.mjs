// Prüft die Zeitpläne und simuliert Runden: node tools/moorhuhn-balance.mjs
import fs from 'node:fs'; import { shots, counts, plans, random, PLACES } from '../lib/moorhuhn-balance.mjs';
const P = JSON.parse(fs.readFileSync(new URL('../moorhuhn.params.json', import.meta.url))), T = P.round.durationSeconds, N = P.round.lanes, R = random(1), G = Object.fromEntries(P.targets.map(t => [t.id, t]));
const HIT = { large: .95, medium: .88, small: .65 }, W = 6, X = i => (i - (N - 1) / 2) * W; // Annahmen zum Menschen: Trefferquote je Größe, Zielzeit siehe aim
const aim = (a, b) => 0.35 + 0.012 * Math.abs(a - b) + 0.15 * R();
const order = [...Array(N).keys()].sort((p, q) => Math.abs(X(p)) - Math.abs(X(q)) || p - q);
// byValue: wartet die Entscheidung auf Wert (true) oder nimmt das nächste Huhn (false)
function round(all, players, walls, byValue) {
  const w = P.weapon, used = order.slice(0, players), tg = used.flatMap(i => all[Math.floor(R() * all.length)].filter(e => e.id !== 'friendly').map(e => ({ lane: i, g: G[e.id], x: X(i) + PLACES[e.place].x, z: PLACES[e.place].z, up: e.t, down: e.t + P.spawning.riseSeconds + G[e.id].upSeconds })));
  const pl = used.map(i => ({ i, x: X(i), a: 0, ready: 0, mag: w.shotsPerMagazine, tgt: null, at: 0, kills: 0, own: 0, pts: 0, idle: 0 })); const dt = 0.02;
  for (let t = 0; t < T; t += dt) { const act = tg.filter(s => !s.dead && t >= s.up + .1 && t < s.down); for (const p of pl.sort(() => R() - .5)) {
    const ang = s => Math.atan2(s.x - p.x, s.z) * 57.3; if (p.tgt && (p.tgt.dead || t >= p.tgt.down)) p.tgt = null;
    if (!p.tgt) { let best = null, c = 1e9; for (const s of act) if (!s.dead && t < s.down - .3 && (!walls || s.lane === p.i)) { const v = Math.abs(ang(s) - p.a) - (byValue ? s.g.points * HIT[s.g.id] * 3 : 0); if (v < c) { c = v; best = s; } } if (best) { p.tgt = best; p.at = t + aim(ang(best), p.a); } else if (t >= p.ready) p.idle += dt; }
    if (p.tgt && t >= p.at && t >= p.ready) { const s = p.tgt; p.a = ang(s); p.mag--; if (R() < HIT[s.g.id]) { s.dead = true; p.kills++; p.pts += s.g.points; if (s.lane === p.i) p.own++; p.tgt = null; } else p.at = t + .3; if (p.mag) p.ready = t + w.cooldownSeconds; else { p.ready = t + w.reloadSeconds; p.mag = w.shotsPerMagazine; } }
  } }
  const sum = k => pl.reduce((a, p) => a + p[k], 0) / players; return { good: tg.length / players, kills: sum('kills'), stolen: sum('kills') - sum('own'), pts: sum('pts'), idle: sum('idle') / T };
}
const avg = (...a) => { const s = {}, r = 24; for (let i = 0; i < r; i++) for (const [k, v] of Object.entries(round(...a))) s[k] = (s[k] || 0) + v / r; return s; };
console.log('Abfeuerbare Schüsse je Runde:', shots(P));
for (const v of ['A', 'B']) {
  const C = P.variants[v], n = counts(P, C), all = plans(P, v), good = P.targets.filter(t => t.points > 0).reduce((a, t) => a + n[t.id], 0);
  console.log(`\n${v}: ${JSON.stringify(n)}, treffbar ${good} = ${(100 * good / shots(P)).toFixed(0)} % der Schüsse, ${all.length} Zeitpläne`);
  for (const t of P.targets) { const d = all.flatMap(p => { const e = p.filter(x => x.id === t.id); return e.slice(1).map((x, i) => x.t - e[i].t); }), m = d.reduce((a, b) => a + b, 0) / d.length, sd = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / d.length); console.log(`  ${t.id}: alle ${m.toFixed(2)} s, ${Math.min(...d).toFixed(2)} bis ${Math.max(...d).toFixed(2)} s, Schwankung ${(100 * sd / m).toFixed(0)} %`); }
  const S = P.spawning; let clash = 0, max = 0; for (const p of all) p.forEach((e, i) => { const over = p.slice(0, i).filter(f => f.t + S.riseSeconds + G[f.id].upSeconds + S.sinkSeconds > e.t); max = Math.max(max, over.length + 1); clash += over.some(f => f.place === e.place); }); console.log(`  doppelt belegte Plätze ${clash}, höchstens ${max} Ziele zugleich je Bahn, letztes Ziel spätestens bei ${Math.max(...all.map(p => p.at(-1).t)).toFixed(1)} s`);
  for (const k of v === 'A' ? [1] : [2, 3, 4, 6, 8]) for (const val of v === 'A' ? [false, true] : [true]) { const a = avg(all, k, C.laneWalls, val); console.log(`  ${k} Spieler${v === 'A' ? (val ? ', nach Wert' : ', nächstes Huhn') : ''}: ${a.good.toFixed(0)} Ziele je Bahn | je Spieler ${a.kills.toFixed(0)} Abschüsse, davon ${a.stolen.toFixed(0)} von fremden Bahnen, ${a.pts.toFixed(0)} Punkte, ohne Ziel ${(100 * a.idle).toFixed(0)} %`); }
}
