// Rechnet den Nachschub der Ziele gegen die Feuerrate und simuliert Runden: node tools/moorhuhn-balance.mjs
import fs from 'node:fs'; import { variant, balance } from '../lib/moorhuhn-balance.mjs';
const P = JSON.parse(fs.readFileSync(new URL('../moorhuhn.params.json', import.meta.url)));
let seed = 1; const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const HIT = { large: .95, medium: .88, small: .65 }; const W = 6; // Annahmen zum Menschen: Trefferquote je Größe, Zielzeit siehe aim
const aim = (a, b) => 0.35 + 0.012 * Math.abs(a - b) + 0.15 * R(); // s, je Grad Schwenk etwas mehr
export function round(C, players, T = P.round.durationSeconds) {
  const N = P.round.lanes, X = i => (i - (N - 1) / 2) * W, S = C.spawning, b = balance(P, C), pool = b.pool, dt = 0.02, slots = [], order = [...Array(N).keys()].sort((p, q) => Math.abs(X(p)) - Math.abs(X(q)) || p - q);
  for (let i = 0; i < N; i++) for (let k = 0; k < S.targetsPerLane; k++) slots.push({ lane: i, next: 0 });
  const I = b.interval, spawn = (s, t) => { const g = pool[Math.floor(R() * pool.length)], up = t + 0.5 + I.min - 0.5 + R() * (I.max - I.min); Object.assign(s, { g, x: X(s.lane) + (R() - .5) * 4, z: 9 + 4 * Math.floor(R() * 3), up: up, down: up + S.riseSeconds + g.upSeconds, dead: false, seen: false, next: up + S.riseSeconds + g.upSeconds + S.sinkSeconds + .05 }); };
  const pl = order.slice(0, players).map(i => ({ x: X(i), a: 0, ready: 0, mag: C.weapon.shotsPerMagazine, tgt: null, at: 0, kills: 0, idle: 0 })); let good = 0, lost = 0, vis = 0, n = 0;
  for (const s of slots) spawn(s, 0);
  for (let t = 0; t < T; t += dt) {
    let v = 0; for (const s of slots) { if (t >= s.next) spawn(s, t); if (!s.seen && t >= s.up) { s.seen = true; if (s.g.points > 0) good++; } if (s.seen && !s.dead && t < s.down && s.g.points > 0) v++; } vis += v; n++;
    for (const p of pl.sort(() => R() - .5)) {
      const ang = s => Math.atan2(s.x - p.x, s.z) * 57.3;
      if (p.tgt && (p.tgt.dead || t >= p.tgt.down || !p.tgt.seen || p.tid !== p.tgt.up)) { if (p.tgt.dead && p.tid === p.tgt.up) lost++; p.tgt = null; }
      if (!p.tgt) { let best = null, w = 1e9; for (const s of slots) if (s.seen && !s.dead && t > s.up + .1 && t < s.down - .3 && s.g.points > 0) { const c = Math.abs(ang(s) - p.a) - s.g.points * .4; if (c < w) { w = c; best = s; } } if (best) { p.tgt = best; p.tid = best.up; p.at = t + aim(ang(best), p.a); } else if (t >= p.ready) p.idle += dt; }
      if (p.tgt && t >= p.at && t >= p.ready) { const s = p.tgt; p.a = ang(s); p.mag--; if (R() < HIT[s.g.id]) { s.dead = true; p.kills++; p.tgt = null; if (C.spawning.refillOnHit) s.next = t; } else p.at = t + .3; if (p.mag) p.ready = t + C.weapon.cooldownSeconds; else { p.ready = t + C.weapon.reloadSeconds; p.mag = C.weapon.shotsPerMagazine; } }
    }
  }
  return { good, kills: pl.reduce((a, p) => a + p.kills, 0), lost, vis: vis / n, idle: pl.reduce((a, p) => a + p.idle, 0) / players / T };
}
const avg = (C, pl, r = 60) => { const a = {}; for (let i = 0; i < r; i++) for (const [k, v] of Object.entries(round(C, pl))) a[k] = (a[k] || 0) + v / r; return a; };
const show = (name, C) => {
  const b = balance(P, C), T = P.round.durationSeconds; console.log(`\n${name}: Pause ${C.weapon.cooldownSeconds} s, Nachladen ${C.weapon.reloadSeconds} s, ${C.spawning.targetsPerLane} Ziel(e) je Bahn, unten ${b.interval.min}-${b.interval.max} s\n  Waffe höchstens ${b.capacity.toFixed(2)}/s = ${(b.capacity * T).toFixed(0)} je Runde; treffbare Ziele rechnerisch ${b.good.toFixed(2)}/s = ${(b.good / b.capacity).toFixed(2)}-fach`);
  for (const n of [1, 2, 3, 4, 6, 8]) { const a = avg(C, n); console.log(`  ${n} Spieler: ${a.good.toFixed(0)} Ziele, ${a.vis.toFixed(1)} gleichzeitig | Abschüsse ${a.kills.toFixed(0)} (${(a.kills / n).toFixed(0)} je Spieler, ${(100 * a.kills / a.good).toFixed(0)} % der Ziele) | weggeschnappt ${a.lost.toFixed(0)} | ohne Ziel ${(100 * a.idle).toFixed(0)} %`); }
};
show('A / bisher', variant(P, 'A')); show('B neu', variant(P, 'B'));
console.log('\nFeuerpause im Vergleich (B, 4 Spieler, Nachschub immer 1,5-fach)');
for (const cd of [1, .9, .8, .7, .6, .5]) { const C = structuredClone(variant(P, 'B')); C.weapon.cooldownSeconds = cd; const b = balance(P, C), s = avg(C, 1, 40), D = structuredClone(variant(P, 'A')); D.weapon.cooldownSeconds = cd; const solo = avg(D, 1, 40).kills / P.round.durationSeconds, a = avg(C, 4, 40); console.log(`  ${cd.toFixed(1)} s: Waffe ${b.capacity.toFixed(2)}/s, Mensch bei vollem Feld ${solo.toFixed(2)}/s (${(100 * solo / b.capacity).toFixed(0)} %) | ${a.good.toFixed(0)} Ziele, weggeschnappt ${a.lost.toFixed(0)}, ohne Ziel ${(100 * a.idle).toFixed(0)} %`); }
