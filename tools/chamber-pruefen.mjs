// Prüft den Grundriss des Containerhofs ohne Spiel: node tools/chamber-pruefen.mjs [bild.json]. Endet mit Fehler, wenn eine Regel verletzt ist.
import fs from 'node:fs'; import * as A from '../lib/chamber-arena.mjs';
const R = A.rects(A.GRUNDRISS), G = A.wegpunkte(R), s = A.sichtlinien(R, .75), e = A.engstelle(R), E = A.einstiege(R); let fehler = 0;
const p = (name, ok, wert) => { console.log(ok ? 'ok    ' : 'FEHLER', name + ':', wert); if (!ok) fehler++; };
p('Blöcke überlappen sich nicht', !A.ueberlappt(R), R.length + ' Blöcke');
p('Gänge mindestens 2,5 m breit', e.e >= 2.5 - 1e-9, e.e.toFixed(2) + ' m');
p('höchstens 1 % der Sichtlinien außerhalb des Mittelgangs über 15 m', s.anteilUeber15 <= .01, (s.anteilUeber15 * 100).toFixed(2) + ' %, längste ' + s.max.toFixed(1) + ' m');
p('Mittelgang lang', s.gang > 18, s.gang.toFixed(1) + ' m');
p('alle Wegpunkte verbunden', A.zusammen(G), G.N.length + ' Punkte, ' + G.K.flat().length / 2 + ' Wege');
p('jeder Ort hat zwei Zugänge (kein Weg ist der einzige)', A.bruecken(G) === 0, A.bruecken(G) + ' einzige Wege');
const boden = A.punkte(R, .5, .45), blind = boden.filter(q => !G.N.some(n => A.sicht(R, ...q, ...n))); p('von überall ist ein Wegpunkt zu sehen', !blind.length, blind.length + ' von ' + boden.length + ' Stellen blind');
const quer = [-1, 1].map(v => G.K.some((k, i) => k.some(j => Math.abs(G.N[i][1]) < 1.7 && v * G.N[j][1] > 4.1))); p('vom Mittelgang geht es nach beiden Seiten', quer.every(Boolean), quer.join(', '));
let nah = 99; E.forEach((a, i) => E.forEach((b, j) => { if (j < i) nah = Math.min(nah, Math.hypot(a.x - b.x, a.z - b.z)); })); p('12 Einstiegspunkte ohne Blick in den Mittelgang, mindestens 4 m auseinander', E.length === 12 && nah >= 4, E.length + ' Punkte, ' + nah.toFixed(1) + ' m');
const sehen = E.map(a => E.filter(b => b !== a && A.sicht(R, a.x, a.z, b.x, b.z)).length); p('erste acht Startplätze sehen sich höchstens zu zweit', Math.max(...E.slice(0, 8).map(a => E.slice(0, 8).filter(b => b !== a && A.sicht(R, a.x, a.z, b.x, b.z)).length)) <= 2, 'über alle zwölf: ' + sehen.join(' '));
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ R, g: A.GRUNDRISS, ...G, s: E }));
process.exitCode = fehler ? 1 : 0;
