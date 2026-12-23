// Aufruf: node tools/mcp.mjs <werkzeug> ['<json>'] [bilddatei]
import { connect } from '../lib/pmcp.mjs'; import fs from 'node:fs';
const [,, tool, json, out] = process.argv; const m = await connect();
try { const r = await m.call(tool, json ? JSON.parse(json) : {}); if (r?.image) { fs.writeFileSync(out || 'shot.png', r.image); console.log(r.text); } else console.log(typeof r === 'string' ? r : JSON.stringify(r)); } catch (e) { console.error(e.message); process.exitCode = 1; } finally { m.close(); }
