// Kleiner MCP-Client: startet den offiziellen Server pummel-party-mcp und ruft dessen Werkzeuge auf.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path';
// Nimmt die von npx bereits geladene Version 1.0.1 (schneller Start), sonst npx selbst.
function serverCmd() {
  const root = path.join(process.env.LOCALAPPDATA || '', 'npm-cache', '_npx');
  for (const d of fs.existsSync(root) ? fs.readdirSync(root) : []) {
    const pk = path.join(root, d, 'node_modules', 'pummel-party-mcp');
    try { const j = JSON.parse(fs.readFileSync(path.join(pk, 'package.json'), 'utf8')); if (j.version === '1.0.1') return [process.execPath, [path.join(pk, typeof j.bin === 'string' ? j.bin : Object.values(j.bin)[0])]]; } catch {}
  }
  return ['cmd', ['/c', 'npx', '-y', 'pummel-party-mcp@1.0.1']];
}
export async function connect() {
  const [cmd, args] = serverCmd();
  const p = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '1' } });
  let buf = '', id = 0; const wait = new Map();
  p.stdout.setEncoding('utf8');
  p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!l) continue; let m; try { m = JSON.parse(l); } catch { continue; } if (m.id != null && wait.has(m.id)) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.rej(new Error(JSON.stringify(m.error))) : w.res(m.result); } } });
  p.on('exit', () => { for (const w of wait.values()) w.rej(new Error('MCP-Server beendet')); });
  const rpc = (method, params) => new Promise((res, rej) => { const i = ++id; wait.set(i, { res, rej }); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: i, method, params }) + '\n'); });
  await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'modpack-generator', version: '1' } });
  p.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  const call = async (name, args = {}) => {
    const r = await rpc('tools/call', { name, arguments: args });
    const text = (r.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n');
    if (r.isError) throw new Error(`${name}: ${text}`);
    const img = (r.content || []).find(c => c.type === 'image');
    if (img) return { image: Buffer.from(img.data, 'base64'), text };
    // Zu lange Antworten kommen gekürzt mit einem Hinweissatz davor: "[Step results omitted ...]\n{...}"
    const k = text.startsWith('[') ? text.indexOf('\n{') : -1;
    try { return JSON.parse(text); } catch { if (k > 0) try { return JSON.parse(text.slice(k + 1)); } catch {} return text; }
  };
  // Führt beliebig viele Schritte in Paketen aus; $id-Verweise gehen nur innerhalb eines Pakets.
  const batch = async steps => { const out = {}; for (let i = 0; i < steps.length; i += 100) { const part = steps.slice(i, i + 100); const r = await call('run_batch', { steps: part }); for (const s of r.results) { if (!s.ok) throw new Error(`Schritt ${i + s.index} (${s.tool} ${s.id || ''}): ${JSON.stringify(s.error)} :: ${JSON.stringify(part[s.index])}`); if (s.id) out[s.id] = s.result; } } return out; };
  return { call, batch, close: () => { p.stdin.end(); setTimeout(() => p.kill(), 300); } };
}
