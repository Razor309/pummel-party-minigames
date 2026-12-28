// Balance Moorhuhn: Zahl der Ziele je Bahn und Runde = Anteil (shareOfShots) × abfeuerbare Schüsse. Zeitpläne je Bahn mit schwankenden Abständen.
export const KILL_DELAY = 0.05;
export const ROWS = [{ z: 9, y: 0, x: [-1.7, 1.7] }, { z: 13, y: 1.1, x: [-2, 0, 2] }, { z: 17, y: 2.2, x: [-1.9, 0, 1.9] }]; // Plätze einer Bahn
export const PLACES = ROWS.flatMap(r => r.x.map(x => ({ x, y: r.y, z: r.z })));
export const random = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Schüsse, die ein Spieler in einer Runde höchstens abfeuern kann
export function shots(P) { const w = P.weapon; let n = 0; for (let t = 0; t < P.round.durationSeconds - 1e-9; n++) t += (n + 1) % w.shotsPerMagazine ? w.cooldownSeconds : w.reloadSeconds; return n; }
export const counts = (P, C) => Object.fromEntries(P.targets.map(t => [t.id, Math.round(C.shareOfShots[t.id] * shots(P))]));
// Zeitplan einer Bahn: [{ t, id, place }]. Abstände je Sorte gleichverteilt um den Mittelwert, Standardabweichung intervalDeviation (20 % heißt ±35 %, z. B. 2 bis 4 s bei 3 s)
export function plan(P, C, R) {
  const S = P.spawning, T = P.round.durationSeconds, n = counts(P, C), half = Math.sqrt(3) * S.intervalDeviation;
  for (let tries = 0; tries < 5000; tries++) {
    const ev = [];
    for (const t of P.targets) {
      const k = n[t.id], mean = T / k, d = Array.from({ length: k - 1 }, () => 1 + (2 * R() - 1) * half), f = (k - 1) / d.reduce((a, b) => a + b, 0); // f hält die Gesamtzahl der Runde genau ein
      let at = 0.2 + R() * Math.max(0.1, mean - 1.2); for (let i = 0; i < k; i++) { ev.push({ t: at, id: t.id, up: t.upSeconds }); at += (d[i] || 0) * f * mean; }
    }
    ev.sort((a, b) => a.t - b.t); const free = PLACES.map(() => 0); let last = -1, ok = true;
    for (const e of ev) { const c = free.map((f, i) => i).filter(i => free[i] <= e.t && i !== last); if (!c.length) { ok = false; break; } e.place = last = c[Math.floor(R() * c.length)]; free[last] = e.t + S.riseSeconds + e.up + S.sinkSeconds + KILL_DELAY + S.gapSeconds; }
    if (ok) return ev.map(({ t, id, place }) => ({ t: +t.toFixed(3), id, place }));
  }
  throw new Error('Kein Zeitplan ohne doppelt belegte Plätze gefunden');
}
export const plans = (P, v) => { const R = random(v.charCodeAt(0) * 1000); return Array.from({ length: P.variants[v].plans }, () => plan(P, P.variants[v], R)); };
