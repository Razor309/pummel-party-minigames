// Stellt eine Internetleitung zwischen Gast und Host nach (UDP). node leitung.mjs <Port> <Zielport> <Datei mit Einstellungen>
// Einstellungen je Richtung: "<Verzoegerung ms> <Schwankung ms> <Verlust %> <Aussetzer alle s> <Aussetzer Dauer ms>", die Datei wird laufend neu gelesen.
import dgram from 'node:dgram'; import fs from 'node:fs';
const [,, port, ziel, datei] = process.argv; const guests = new Map(); let k = [0, 0, 0, 0, 0], n = 0, weg = 0, bytes = 0, t0 = Date.now();
const lies = () => { try { k = fs.readFileSync(datei, 'utf8').trim().split(/\s+/).map(Number); } catch {} }; lies(); setInterval(lies, 500);
const los = f => { n++; const s = (Date.now() - t0) / 1000; const pause = k[3] > 0 && (s % k[3]) * 1000 < k[4]; if (pause || Math.random() * 100 < k[2]) { weg++; return; } const d = k[0] + Math.random() * k[1]; d > 0 ? setTimeout(f, d) : f(); };
const vorn = dgram.createSocket('udp4');
vorn.on('message', (m, r) => { const id = r.address + ':' + r.port; let g = guests.get(id); if (!g) { g = dgram.createSocket('udp4'); g.on('message', a => { bytes += a.length; los(() => vorn.send(a, r.port, r.address)); }); g.on('error', () => {}); g.bind(0, '127.0.0.1'); guests.set(id, g); console.log('Gast', id); } bytes += m.length; los(() => g.send(m, +ziel, '127.0.0.1')); });
vorn.on('error', e => { console.log(e.message); }); vorn.bind(+port, '127.0.0.2', () => console.log('bereit'));
setInterval(() => { console.log(new Date().toISOString().slice(11, 19), 'Pakete', n, 'verloren', weg, 'KB', Math.round(bytes / 1024), 'Leitung', k.join(' ')); n = weg = bytes = 0; }, 10000);
