// Containerhof für „One in the Chamber“: Grundriss als Rechtecke, dazu Sichtlinien, Gangbreiten, Einstiegspunkte und Wegpunkte der Bots. Läuft ohne Spiel.
export const HALF = 12, GANG = 1.6; // halbe Kantenlänge und halbe Breite des Mittelgangs in Metern
// art: Modell; x, z = Mitte; r = 90 heißt um 90 Grad gedreht. Maße der Modelle in Metern (Breite, Tiefe), alle 2,6 hoch
export const ARTEN = { container: [6, 2.5], halb: [3, 2.5], kisten: [2, 2], zaun: [3, .4] };
export const masse = o => { const [w, d] = ARTEN[o.art]; return o.r ? [d, w] : [w, d]; };
export const rects = l => l.map(o => { const [w, d] = masse(o); return [o.x - w / 2, o.z - d / 2, o.x + w / 2, o.z + d / 2]; });
// Die Arena ist punktsymmetrisch: halbe Liste angeben, der Rest entsteht durch Drehung um 180 Grad
export const spiegeln = l => l.flatMap(o => o.x === 0 && o.z === 0 ? [o] : [o, { ...o, x: -o.x, z: -o.z, gegen: true }]);
export const abstand = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));
export const frei = (R, x, z, m) => Math.abs(x) <= HALF - m && Math.abs(z) <= HALF - m && R.every(r => abstand(r, [x, z, x, z]) >= m - 1e-9);
export function sicht(R, ax, az, bx, bz, m = 0) { // Strecke gegen alle Rechtecke, m = Rand
  const dx = bx - ax, dz = bz - az;
  for (const r of R) { let t0 = 0, t1 = 1, hit = true; for (const [p, d, lo, hi] of [[ax, dx, r[0] - m, r[2] + m], [az, dz, r[1] - m, r[3] + m]]) { if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) { hit = false; break; } } else { let u = (lo - p) / d, v = (hi - p) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) { hit = false; break; } } } if (hit) return false; }
  return true;
}
export function punkte(R, s, m) { const p = []; for (let x = -HALF + s / 2; x < HALF; x += s) for (let z = -HALF + s / 2; z < HALF; z += s) if (frei(R, x, z, m)) p.push([x, z]); return p; }
const imGang = p => Math.abs(p[1]) <= GANG, amGang = p => Math.abs(p[1]) < 4.1; // am Gang: im Gang oder in den Lücken zwischen seinen Containern
// Längste Sichtlinie außerhalb des Mittelgangs und Anteil der Paare über 15 m
export function sichtlinien(R, s = 1) { const p = punkte(R, s, .4); let max = 0, von, lang = 0, n = 0, gang = 0, zuviel = 0; for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) { const d = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]); const g = amGang(p[i]) && amGang(p[j]); if (d < 3) continue; n++; if (d <= (g ? gang : Math.min(max, 15))) continue; if (!sicht(R, ...p[i], ...p[j])) continue; if (g) gang = d; else { if (d > 15) { lang++; zuviel += d - 15; } if (d > max) { max = d; von = [p[i], p[j]]; } } } return { max, von, gang, anteilUeber15: lang / n, zuviel: zuviel / n }; }
// Engste Stelle: Blöcke berühren sich (Abstand 0) oder lassen mindestens so viel Platz
export function engstelle(R) { let e = 99, wo; const W = [[-HALF - 1, -HALF - 1, -HALF, HALF + 1], [HALF, -HALF - 1, HALF + 1, HALF + 1], [-HALF - 1, -HALF - 1, HALF + 1, -HALF], [-HALF - 1, HALF, HALF + 1, HALF + 1]]; const A = [...R, ...W]; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < A.length; j++) { const d = abstand(A[i], A[j]); if (d > .02 && d < e) { e = d; wo = [i, j]; } } return { e, wo }; }
export function ueberlappt(R) { for (let i = 0; i < R.length; i++) { const a = R[i]; if (a[0] < -HALF - .01 || a[2] > HALF + .01 || a[1] < -HALF - .01 || a[3] > HALF + .01) return true; for (let j = 0; j < i; j++) { const b = R[j]; if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > .02 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > .02) return true; } } return false; }
// Wegpunkte: Raster von 3 m, jeder Punkt rückt bis 1 m dorthin, wo am meisten Platz ist. Berechnet wird die Hälfte z < 0, die andere entsteht durch Drehung um 180 Grad
export function wegpunkte(R) {
  const luft = (x, z) => Math.min(HALF - Math.abs(x), HALF - Math.abs(z), ...R.map(r => abstand(r, [x, z, x, z]))); const N = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const cx = -10.5 + 3 * i, cz = -10.5 + 3 * j; let best = null, bv = .85; for (let dx = -1; dx <= 1; dx += .25) for (let dz = -1; dz <= 1; dz += .25) { const v = Math.min(luft(cx + dx, cz + dz), 1.8) - .05 * Math.hypot(dx, dz); if (v > bv) { bv = v; best = [cx + dx, cz + dz]; } } if (best && N.every(n => Math.hypot(n[0] - best[0], n[1] - best[1]) > 1.3)) N.push(best); }
  for (const [x, z] of [...N]) if (N.every(n => Math.hypot(n[0] + x, n[1] + z) > 1.3)) N.push([-x, -z]);
  const K = N.map(() => []); for (let i = 0; i < N.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(N[i][0] - N[j][0], N[i][1] - N[j][1]) <= 5.2 && sicht(R, ...N[i], ...N[j], .6)) { K[i].push(j); K[j].push(i); }
  return { N, K };
}
export function zusammen({ N, K }, ohne) { const s = ohne ? N.map((_, i) => i).find(i => i !== ohne[0]) : 0, seen = new Set([s]), q = [s]; while (q.length) { const i = q.pop(); for (const j of K[i]) if (!seen.has(j) && !(ohne && ((i === ohne[0] && j === ohne[1]) || (i === ohne[1] && j === ohne[0])))) { seen.add(j); q.push(j); } } return seen.size === N.length; }
export function bruecken(G) { let n = 0; G.K.forEach((k, i) => k.forEach(j => { if (j < i && !zusammen(G, [i, j])) n++; })); return n; }
// Einstiegspunkte: kein Blick auf den Mittelgang, möglichst weit auseinander, Blick dorthin, wo am meisten Platz ist
export function einstiege(R, n = 12) {
  const gang = []; for (let x = -HALF + .5; x < HALF; x += .5) for (const z of [-1.2, 0, 1.2]) if (frei(R, x, z, .3)) gang.push([x, z]);
  const p = punkte(R, .5, 1).filter(q => !imGang(q) && gang.every(g => !sicht(R, ...q, ...g))); if (!p.length) return []; let best = [], bv = 0;
  for (let k = 0; k < p.length; k += 3) { const s = [p[k]]; let min = 99; while (s.length < n) { let b = null, v = 0; for (const q of p) { const d = Math.min(...s.map(a => Math.hypot(a[0] - q[0], a[1] - q[1]))); if (d > v) { v = d; b = q; } } if (!b) break; s.push(b); min = Math.min(min, v); } if (s.length === n && min > bv) { bv = min; best = s; } }
  return best.map(([x, z]) => { let r = 0, v = 0; for (let a = 0; a < 360; a += 15) { let d = 0; while (d < 14 && frei(R, x + Math.sin(a * Math.PI / 180) * (d + .5), z + Math.cos(a * Math.PI / 180) * (d + .5), .3)) d += .5; if (d > v) { v = d; r = a; } } return { x, z, r, platz: bv }; });
}
// Wiedereinstiege je Spieler. Das Spiel lost den Platz aus der Todeszeit in Hundertstelsekunden: Wer gleichzeitig stirbt, bekommt dieselbe Nummer aus seiner Liste.
// Deshalb hat jeder Spieler eine eigene Liste mit allen Plätzen, je Spieler um einen Platz versetzt. Gleiche Nummer heißt dann immer anderer Platz
export const SPIELER = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'].map(n => 'Player' + n);
export const verteilt = E => SPIELER.flatMap((spieler, p) => E.map((_, k) => ({ ...E[(k + p) % E.length], spieler })));
// Der gewählte Grundriss (gefunden durch schrittweises Verbessern, geprüft mit tools/chamber-pruefen.mjs)
export const GRUNDRISS = spiegeln([
  { art: 'container', x: -2, z: 2.85 }, { art: 'container', x: 6.5, z: 2.85 }, { art: 'halb', x: 10.75, z: 4, r: 90 },
  { art: 'halb', x: -10.5, z: 4 }, { art: 'halb', x: -10.5, z: 6.5 }, { art: 'container', x: 2.75, z: 8 }, { art: 'zaun', x: -3.5, z: 10.5, r: 90 },
]);
// Startplätze zum Rundenstart: keiner sieht einen anderen, denn beim Start gibt es im Spiel keine Schonzeit. Punktsymmetrisch, r = Blickrichtung in Grad.
// Passend zum Grundriss gesucht (Abstand, Körperbreite, Platz für die Kamera hinter der Figur). Wer den Grundriss ändert, prüft mit tools/chamber-pruefen.mjs nach
export const STARTS = [[7, 7.5, 230], [2, 10.5, 90], [-1.5, 6, 90], [-6, 2.5, 0]].flatMap(([x, z, r]) => [{ x, z, r }, { x: -x, z: -z, r: r + 180 }]);
// Sehen sich zwei Stellen auch dann nicht, wenn jede Figur bis m Meter versetzt steht?
export const verdeckt = (R, a, b, m) => { const um = q => [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].map(([x, z]) => [q.x + x, q.z + z]).filter(([x, z]) => frei(R, x, z, .3)); return !um(a).some(p => um(b).some(q => sicht(R, ...p, ...q))); };
// Wie weit man vom Platz aus geradeaus sieht, in Metern: In der Startsperre stehen alle still und sollen in eine Gasse schauen, nicht in eine Ecke
export function blick(R, { x, z, r }) { const s = Math.sin(r * Math.PI / 180), c = Math.cos(r * Math.PI / 180); let d = 0; while (d < 2 * HALF && frei(R, x + s * (d + .1), z + c * (d + .1), .02)) d += .1; return d; }
// Freier Platz hinter der Figur bis 2,2 m: Die Schulterkamera steht 2 m zurück und 0,5 m rechts
export function kameraplatz(R, { x, z, r }) { const s = Math.sin(r * Math.PI / 180), c = Math.cos(r * Math.PI / 180); let d = 0; while (d < 2.2 && frei(R, x - s * (d + .1) + c * Math.min(.5, d / 4), z - c * (d + .1) - s * Math.min(.5, d / 4), .2)) d += .1; return d; }
