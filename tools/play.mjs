// Testlauf: node tools/play.mjs '{"players":2,"ai":false,"out":"C:/…","steps":[["input","down:w wait:1 up:w"],["wait",2],["shot","a"],["state"],["events"]]}'
import { connect } from '../lib/pmcp.mjs'; import { spawnSync, spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)); const exe = path.join(here, 'gameinput/bin/Release/net10.0-windows/gameinput.exe');
const a = process.argv[2]; const o = JSON.parse(fs.existsSync(a) ? fs.readFileSync(a, 'utf8') : a);
const sleep = s => new Promise(r => setTimeout(r, s * 1000)); const m = await connect(); const out = o.out || '.'; fs.mkdirSync(out, { recursive: true });
const st = async () => { try { return await m.call('get_playtest_state'); } catch { return null; } };
const brief = s => s && ({ t: s.minigame?.timeRemaining, r: s.minigame?.round, st: s.minigame?.state, p: s.players.map(p => `${p.name}:${p.score} (${[p.position.x, p.position.y, p.position.z].map(v => v.toFixed(1))})${p.alive ? '' : ' TOT'}${p.heldItem ? ' ' + p.heldItem.replace(/\d*\(Clone\)/, '') : ''}`).join(' | ') });
let kid, answers = []; // dauerhaft laufendes Eingabeprogramm, siehe gameinput stdin
const live = seq => { if (!kid) { kid = spawn(exe, ['focus', 'stdin']); answers.push(() => {}); kid.stdout.on('data', d => { for (const l of String(d).split('\n')) if (l.trim()) { if (!/^ok/.test(l)) console.log('input:', l.trim()); answers.shift()?.(); } }); } return new Promise(r => { answers.push(r); kid.stdin.write(seq + '\n'); }); };
let since = 0; let pending = [];
try {
  if (o.start !== false) { try { await m.call('stop_playtest'); } catch {} await m.call('start_playtest', { players: o.players || 2, aiOnly: !!o.ai }); }
  let s, t0 = Date.now();
  while (Date.now() - t0 < 35000) { s = await st(); if (s?.minigame?.state === 'Playing') break; if (!o.ai && s?.minigame?.state === 'Initializing') { const r = spawnSync(exe, ['focus', 'tap:space wait:0.2'], { encoding: 'utf8' }); if (r.status === 2) throw new Error('Spiel nicht im Vordergrund'); } await sleep(0.5); }
  console.log('Runde läuft nach', ((Date.now() - t0) / 1000).toFixed(1), 's', s?.minigame?.state);
  // Ereignisse laufend abholen (der Ring im Spiel fasst nur 500)
  const all = []; let polling = true, busy = Promise.resolve(); const poll = async () => { try { const e = await m.call('get_playtest_events', { sinceId: since, max: 500 }); since = e.nextId; all.push(...e.entries); } catch {} };
  const loop = (async () => { while (polling) { await (busy = poll()); await sleep(0.7); } })();
  for (const [k, v] of o.steps || []) {
    if (k === 'wait') await sleep(v);
    else if (k === 'input') { const r = spawnSync(exe, ['focus', v], { encoding: 'utf8' }); if (r.stdout.trim() !== 'ok') console.log('input:', r.stdout.trim(), r.status); }
    else if (k === 'bg') pending.push(new Promise(res => { const c = spawn(exe, ['focus', v]); c.stdout.on('data', d => { if (!/^ok/.test(d)) console.log('bg:', String(d).trim()); }); c.on('exit', res); }));
    else if (k === 'hunt') { // läuft auf den nächsten Gegner zu und schlägt, wenn er vor der Nase steht
      const end = Date.now() + v * 1000; while (Date.now() < end) { const s = await st(); const me = s?.players.find(p => p.name === 'Player'); if (!me?.alive || s.minigame?.state !== 'Playing') { await sleep(0.3); continue; }
        const f = s.players.filter(p => p !== me && p.alive).map(p => [p.position.x - me.position.x, p.position.y - me.position.y]).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0]; if (!f) continue; const dir = f[0] > 0 ? 'd' : 'a', d = Math.abs(f[0]);
        const seq = d < 2.3 && Math.abs(f[1]) < 1.3 ? `down:${dir} wait:0.03 up:${dir} click:l wait:0.15` : Math.abs(me.position.x + f[0]) < 7.5 ? `down:${dir} wait:0.1 up:${dir}` + (f[1] > 2 ? ' tap:space' : '') : 'wait:0.1'; await live(seq); } }
    else if (k === 'fall') { // wartet, bis der Spieler unter Höhe v fällt, und drückt dann einmal
      await live('wait:0'); let y, t1 = Date.now(); do { y = (await st())?.players.find(p => p.name === 'Player')?.position.y; } while (y > v && Date.now() - t1 < 25000); live('click:l'); console.log('Druck bei Höhe', y?.toFixed(1)); }
    else if (k === 'live') await live(v); // Eingabe ohne Startverzögerung, Taste darf über mehrere Schritte gehalten bleiben
    else if (k === 'next') { const r0 = (await st())?.minigame?.round; const t1 = Date.now(); let s; do { await sleep(0.3); s = await st(); } while (!(s?.minigame?.round > r0 && s.minigame.state === 'Playing') && Date.now() - t1 < 40000); }
    else if (k === 'shot') { const r = await m.call('screenshot', { maxWidth: o.width || 1400 }); fs.writeFileSync(path.join(out, v + '.png'), r.image); }
    else if (k === 'state') console.log(JSON.stringify(brief(await st())));
    else if (k === 'events') { await busy; await poll(); const re = new RegExp(v || '.'); for (const x of all.splice(0)) { const l = `${x.playSeconds} ${x.type} ${x.name || ''} ${x.object || ''} ${x.trigger || ''}${x.action || ''} ${x.delta ?? ''} ${x.cause || ''} ${x.receiver || ''}`.replace(/\s+/g, ' '); if (re.test(l)) console.log('  ', l); } }
    else if (k === 'log') { const e = await m.call('get_log', { max: v || 60 }); for (const x of e.entries) if (x.level !== 'info') console.log('  LOG', x.level, x.message.slice(0, 300)); }
  }
  kid?.stdin.end(); polling = false; await loop; await Promise.all(pending);
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { kid?.stdin.end(); if (o.stop !== false) { try { await m.call('stop_playtest'); } catch {} } m.close(); }
