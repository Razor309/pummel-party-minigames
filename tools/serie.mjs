// Bilderserie eines laufenden Testspiels: node tools/serie.mjs <ordner> [Anzahl] [Pause ms]. Danach mit tools/serie.py zum Bogen schneiden.
import { connect } from '../lib/pmcp.mjs'; import fs from 'node:fs'; import path from 'node:path';
const [, , dir, n = 40, pause = 500] = process.argv; fs.mkdirSync(dir, { recursive: true }); const m = await connect();
try { for (let i = 0; i < +n; i++) { const r = await m.call('screenshot', { maxWidth: 1920 }); fs.writeFileSync(path.join(dir, String(i).padStart(3, '0') + '.png'), r.image); await new Promise(f => setTimeout(f, +pause)); } }
catch (e) { console.error(e.message); process.exitCode = 1; } finally { m.close(); }
