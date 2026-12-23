// node tools/assets.mjs <typ> wort1 wort2 …   sucht eingebaute Assets
import { connect } from '../lib/pmcp.mjs'; const [,, type, ...w] = process.argv; const m = await connect();
try { for (const s of w) { const r = await m.call('list_assets', { includeBuiltIn: true, type, search: s.replace('+', ' '), limit: 60 }); console.log(`## ${s} (${r.total})`); console.log(r.assets.map(a => `${a.name}=${a.guid.slice(0, 8)}`).join('; ')); } } catch (e) { console.error(e.message); } finally { m.close(); }
