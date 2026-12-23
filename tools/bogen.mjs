// Kontaktbogen: node tools/bogen.mjs <bild.png> "Name=guidanfang" … (Mod MCP_Werkbank). Eigene Modelle: "own:huhn_braun". Zellen 4x4 Einheiten, Würfel links = 1 Einheit.
import { connect } from '../lib/pmcp.mjs'; import { Builder } from '../lib/build.mjs'; import fs from 'node:fs';
const [, , out, ...items] = process.argv; const m = await connect(); const b = new Builder(m); const W = 6, C = +process.env.CELL || 4;
try {
  await b.open('MCP_Werkbank'); await b.import('palette'); const mat = await b.material('palette', { _MainTex: b.assets.palette, _Glossiness: .15 }); const back = b.obj('Boden', { prop: 'cfc9faf9-3852-4dbe-803b-32cec4c94139', pos: [W * C / 2, -.55, 8], scale: [60, 1, 60], tint: '#6f8f6a' });
  for (const [i, it] of items.entries()) {
    const p = [(i % W) * C, 0, Math.floor(i / W) * C]; let g;
    if (it.startsWith('own:')) { await b.import(it.slice(4)); g = b.obj(it, { prop: b.assets[it.slice(4)], pos: p, mat }); } else { const [n, id] = it.split('='); g = b.obj(it, { prop: await b.find(n, id || ''), pos: p }); }
    b.obj('eins', { prop: 'cfc9faf9-3852-4dbe-803b-32cec4c94139', pos: [p[0] - C * .42, .5, p[2] - 1], scale: [.12, 1, .12], tint: '#ff3030' });
  }
  await b.flush(); const rows = Math.ceil(items.length / W); const r = await m.call('screenshot', { maxWidth: 1600, camera: { position: { x: (W - 1) * C / 2, y: 3 + rows * C * .8, z: -W * C * .55 }, lookAt: { x: (W - 1) * C / 2, y: 0, z: (rows - 1) * C * .5 } } }); fs.writeFileSync(out, r.image);
  await m.call('save_mod', {});
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { m.close(); }
