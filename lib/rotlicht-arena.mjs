// Bahn von „Eulenblick“: Hindernisse und Wege der Bots. x = quer (-8 bis 8), z = Laufrichtung (0 Start, 90 Ziel). Reiner Rechenteil, geprüft in tools/rotlicht-pruefen.mjs
export const MASSE = { kiste: [1.6, 1.6], boot: [4, 1.6], laengs: [1.6, 4], schneeblock: [2.4, 1.2], sperre: [5, 1] }, HOEHE = 1.2; // Grundfläche x, z
export const HINDERNISSE = [['kiste', -4, 9], ['kiste', 4, 9], ['boot', 0, 18], ['schneeblock', -6.8, 27], ['schneeblock', 0, 27], ['schneeblock', 6.8, 27], ['boot', -6, 36], ['boot', 3, 36], ['sperre', -5.5, 45], ['sperre', 5.5, 45],
  ['kiste', -3.5, 54], ['kiste', 3.5, 54], ['laengs', 0, 63], ['schneeblock', -1.5, 72], ['boot', 6, 72], ['kiste', -1.2, 81], ['kiste', 4.2, 81]].map(([art, x, z]) => ({ art, x, z, b: MASSE[art][0], t: MASSE[art][1] }));
// Durchgänge je Reihe: freie Breiten zwischen Wand und Hindernissen. 0 = bündig
export function durchgaenge(W = 16) { const r = {}; for (const h of HINDERNISSE) (r[h.z] ??= []).push(h); return Object.entries(r).flatMap(([z, l]) => { l.sort((a, b) => a.x - b.x); let x = -W / 2; const g = []; for (const h of l) { g.push({ z: +z, b: +(h.x - h.b / 2 - x).toFixed(3) }); x = h.x + h.b / 2; } g.push({ z: +z, b: +(W / 2 - x).toFixed(3) }); return g; }); }
const frei = (x, z, r) => Math.abs(x) <= 8 - r && HINDERNISSE.every(h => Math.abs(x - h.x) > h.b / 2 + r || Math.abs(z - h.z) > h.t / 2 + r);
const klar = (a, b, r) => { const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / .2); for (let i = 0; i <= n; i++) if (!frei(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, r)) return false; return true; };
// Wegpunkte im Raster, Nachbarn verbunden, soweit der Weg frei ist. Letzter Punkt = Ziel
export function wege(L = 90, ziel = 96) {
  const N = []; for (let z = -2; z < L; z += 4) for (const x of [-6.5, -3.2, 0, 3.2, 6.5]) if (frei(x, z, .6)) N.push([x, z]); const K = N.map(() => []); N.push([0, ziel]); K.push([]); const e = N.length - 1, zmax = Math.max(...N.slice(0, e).map(n => n[1]));
  for (let i = 0; i < e; i++) { for (let j = 0; j < i; j++) if (Math.abs(N[i][1] - N[j][1]) <= 4.1 && Math.abs(N[i][0] - N[j][0]) <= 3.4 && klar(N[i], N[j], .55)) { K[i].push(j); K[j].push(i); } if (N[i][1] === zmax) { K[i].push(e); K[e].push(i); } }
  const da = new Set([e]), q = [e]; while (q.length) for (const j of K[q.pop()]) if (!da.has(j)) { da.add(j); q.push(j); } const l = [...da].sort((a, b) => a - b), neu = new Map(l.map((x, i) => [x, i]));
  return { N: l.map(i => N[i]), K: l.map(i => K[i].map(j => neu.get(j))), alle: l.length === N.length };
}
export const STARTS = [-1, 1, -3, 3, -5, 5, -7, 7].map(x => [x, -3]);
