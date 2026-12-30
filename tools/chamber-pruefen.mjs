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
const L = A.SPIELER.map(s => A.verteilt(E).filter(e => e.spieler === s).map(e => e.x + '/' + e.z)), gleich = E.filter((_, k) => new Set(L.map(l => l[k])).size < L.length); p('wer gleichzeitig stirbt, steigt an verschiedenen Plätzen ein, jeder kennt alle Plätze', L.length === 8 && !gleich.length && L.every(l => new Set(l).size === E.length), L.length + ' Spieler, ' + L.flat().length + ' Einträge, ' + gleich.length + ' gleiche');
const S = A.STARTS, paare = S.flatMap((a, i) => S.slice(0, i).map(b => [a, b])), offen = paare.filter(([a, b]) => !A.verdeckt(R, a, b, .5)); p('acht Startplätze, keiner sieht einen anderen (auch 0,5 m versetzt)', S.length === 8 && !offen.length, offen.length + ' von ' + paare.length + ' Paaren sehen sich');
const weit = Math.min(...paare.map(([a, b]) => Math.hypot(a.x - b.x, a.z - b.z))), kam = Math.min(...S.map(s => A.kameraplatz(R, s))); p('Startplätze frei, mindestens 5 m auseinander, 2 m Platz für die Kamera', S.every(s => A.frei(R, s.x, s.z, 1)) && weit >= 5 && kam >= 2, weit.toFixed(1) + ' m Abstand, ' + kam.toFixed(1) + ' m hinter der Figur');
p('von jedem Startplatz ist ein Wegpunkt zu sehen', S.every(s => G.N.some(n => A.sicht(R, s.x, s.z, ...n))), S.length + ' Plätze');
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ R, g: A.GRUNDRISS, ...G, s: E, start: S }));
process.exitCode = fehler ? 1 : 0;
