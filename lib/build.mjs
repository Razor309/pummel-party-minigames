// Baubibliothek: beschreibt Szenen als Objekte und schickt sie in Paketen an den Mod-Editor. Verweise zwischen Objekten sind Zeichenketten "@id".
import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import { spawnSync } from 'node:child_process';
export const ASSETS = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/out');
export const PROPS = { cube: 'cfc9faf9-3852-4dbe-803b-32cec4c94139' };
const V = a => Array.isArray(a) ? { x: a[0], y: a[1], z: a[2] } : typeof a === 'number' ? { x: a, y: a, z: a } : a;
export const rgb = h => { const n = parseInt(h.replace('#', ''), 16); return { r: (n >> 16 & 255) / 255, g: (n >> 8 & 255) / 255, b: (n & 255) / 255, a: 1 }; };
export const rnd = (a, b) => ({ valueType: 'RandomBetweenTwoValues', min: a, max: b });
export class Builder {
  constructor(m) { this.m = m; this.steps = []; this.done = {}; this.n = 0; this.assets = {}; }
  // Mod öffnen (oder anlegen) und vollständig leeren: nur für MCP_-Mods, die der Generator selbst besitzt
  async open(name) {
    this.name = name;
    const mods = await this.m.call('list_mods', {}); const has = JSON.stringify(mods).includes(`"${name}"`);
    await this.m.call(has ? 'open_test_mod' : 'create_test_mod', { name, discardUnsaved: true });
    const h = await this.m.call('get_hierarchy', { maxDepth: 1 }); for (const c of h.children) this.steps.push({ tool: 'delete_object', params: { guid: c.guid } }); await this.flush();
    for (const t of ['weaponHitTrigger', 'tickTrigger', 'onDeathTrigger', 'onRespawnTrigger', 'onFirstSpawnTrigger', 'onRoundEndTrigger']) { for (;;) { try { await this.m.call('remove_action', { scope: 'playerSettings', trigger: t, index: 0 }); } catch (e) { if (process.env.DEBUG) console.log(t, e.message.slice(0, 200)); break; } } }
    await this.m.call('set_mod_settings', { section: 'details', values: { previewImage: null } });
    const a = await this.m.call('list_assets', { location: 'external', limit: 500 }); this.old = a.assets;
    for (const x of a.assets) if (/Prefab|Material/.test(x.type)) await this.m.call('remove_asset', { guid: x.guid, force: true });
    for (const x of a.assets) if (!/Prefab|Material/.test(x.type)) await this.m.call('remove_asset', { guid: x.guid, force: true });
    return this;
  }
  file(n) { return ['.obj', '.png', '.wav', '.jpg', '.ogg', '.mp3'].map(e => path.join(ASSETS, n + e)).find(f => fs.existsSync(f)); }
  async import(...names) { for (const n of names) if (!this.assets[n]) { const f = this.file(n); if (!f) throw new Error('Datei fehlt: ' + n); { const r = await this.m.call('import_asset', { path: f.replaceAll('/', '\\'), name: n }); this.assets[n] = r.guid || r.asset?.guid; if (!this.assets[n]) throw new Error('Import ohne guid ' + JSON.stringify(r).slice(0, 300)); } } return this.assets; }
  async material(name, properties) { const r = await this.m.call('create_material', { name, properties }); return this.assets['mat:' + name] = r.guid || r.asset?.guid; }
  async find(name, idStart = '', type = 'Prop') { const r = await this.m.call('list_assets', { includeBuiltIn: true, type, search: name.trim(), limit: 300 }); const x = r.assets.find(a => a.name.trim() === name.trim() && a.guid.startsWith(idStart)); if (!x) throw new Error(`Asset fehlt: ${name} ${idStart}`); return x.guid; }
  step(tool, params, id) { this.steps.push({ tool, params, ...(id ? { id } : {}) }); return id && '@' + id; }
  // o: {kind, prop, prefab, parent, pos, rot, scale, mat, tint, col ('None'|'Mesh'|…), shadow, active}
  obj(name, o = {}) {
    const id = 'o' + (++this.n); const kind = o.kind || (o.prop ? 'prop' : o.prefab ? 'prefabInstance' : 'empty');
    const p = { kind, name }; if (o.prop) p.prop = o.prop; if (o.prefab) p.prefab = o.prefab; if (o.parent) p.parentGuid = o.parent; if (o.pos) p.position = V(o.pos); if (o.rot) p.rotation = V(o.rot); if (o.scale != null) p.scale = V(o.scale);
    this.step('create_object', p, id); const v = {}; if (o.mat) v.customMaterials = [].concat(o.mat); if (o.tint) v.tintColor = typeof o.tint === 'string' ? rgb(o.tint) : o.tint; if (o.col) v.collisionType = o.col; if (o.shadow) v.shadowCastingMode = o.shadow;
    if (Object.keys(v).length) this.set('@' + id, 'ModProp', v); if (o.off) this.later = [...(this.later || []), '@' + id]; return '@' + id;
  }
  set(guid, component, values) { this.step('set_properties', { guid, component, values }); }
  comp(guid, type, values) { this.step('add_component', { guid, type }); if (values) this.set(guid, type, values); }
  act(at, type, parameters, targetFlags, targets) { const p = { ...at, type }; if (parameters) p.parameters = parameters; if (targetFlags) p.targetFlags = targetFlags; if (targets) p.targets = targets; this.step('add_action', p); }
  // Logic-Auslöser mit Aktionsliste [[typ, parameter, zielFlags, ziele], …]; i = laufende Nummer am Objekt
  logic(guid, type, actions, parameters, i = 0) { if (i === 0) this.comp(guid, 'ModLogic'); this.step('add_trigger', { guid, component: 'ModLogic', type, ...(parameters ? { parameters } : {}) }); for (const a of actions) this.act({ guid, component: 'ModLogic', trigger: `Triggers[${i}]` }, ...a); }
  zone(name, o, slots, props = {}) { const g = this.obj(name, { ...o, kind: 'trigger' }); this.set(g, 'ModTrigger', { ...(o.size ? { Size: V(o.size) } : {}), ...(slots.Hit ? { TriggerOnHit: true } : { TriggerOnEnter: !!slots.Enter, TriggerOnExit: !!slots.Exit, TriggerOnStay: !!slots.Stay }), ...props }); for (const [k, l] of Object.entries(slots)) for (const a of l) this.act({ guid: g, component: 'ModTrigger', trigger: `On${k}Actions` }, ...a); return g; }
  player(trigger, actions, parameters) { if (parameters) this.step('set_trigger', { scope: 'playerSettings', trigger, parameters }); for (const a of actions) this.act({ scope: 'playerSettings', trigger }, ...a); }
  settings(section, values) { this.step('set_mod_settings', { section, values }); }
  spawns(list, extra = {}) { const P = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight']; return list.map((s, i) => { const g = this.obj('Start ' + (i + 1), { kind: 'playerSpawn', pos: s.pos, rot: s.rot }); this.set(g, 'ModPlayerSpawn', { SpawnShape: 'Point', SpawnUsageType: 'InitialSpawn, Respawn', Advanced: true, SharedSpawn: false, ...extra }); this.set(g, 'ModPlayerSpawn', { AllowedPlayers: 'Player' + P[i] }); return g; }); }
  async flush() {
    for (const g of this.later || []) this.steps.push({ tool: 'set_object', params: { guid: g, active: false } }); this.later = [];
    const s = this.steps; this.steps = [];
    for (let i = 0; i < s.length; i += 100) {
      const part = s.slice(i, i + 100); const here = new Set();
      const sub = x => typeof x === 'string' ? (x[0] === '@' ? (this.done[x.slice(1)] || (here.has(x.slice(1)) ? `$${x.slice(1)}.guid` : (() => { throw new Error('Unbekannter Verweis ' + x); })())) : x) : Array.isArray(x) ? x.map(sub) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, sub(v)])) : x;
      const out = part.map(q => { const r = { ...q, params: sub(q.params) }; if (q.id) here.add(q.id); return r; });
      const r = await this.m.call('run_batch', { steps: out }); for (const q of r.results) { if (!q.ok) throw new Error(`Schritt ${i + q.index} ${q.tool}: ${JSON.stringify(q.error).slice(0, 900)} :: ${JSON.stringify(out[q.index]).slice(0, 600)}`); if (q.id) this.done[q.id] = q.result?.guid || q.guid; if (q.result?.warning) console.log('Hinweis', q.tool, q.result.warning); }
    }
  }
  // Prefab: leere Wurzel (oder Art), dann im geöffneten Prefab aufbauen. fn(root) beschreibt den Inhalt.
  async prefab(name, rootKind, fn) {
    const tmp = this.obj(name, { kind: rootKind }); await this.flush(); const r = await this.m.call('create_prefab', { name, fromObject: this.done[tmp.slice(1)] }); const guid = r.guid || r.asset?.guid || r.prefab?.guid; if (!guid) throw new Error('Prefab ohne guid: ' + JSON.stringify(r).slice(0, 300));
    await this.m.call('delete_object', { guid: this.done[tmp.slice(1)] }).catch(() => {});
    await this.m.call('open_prefab', { guid }); const h = await this.m.call('get_hierarchy', { maxDepth: 1 }); try { await fn(h.children[0].guid, guid); await this.flush(); } finally { await this.m.call('close_prefab', {}); } return guid;
  }
  // Vorschaubild: gestellte Zusatzobjekte (fn) nur fürs Foto, Titel per tools/titel.py, danach wieder entfernt
  async preview(file, cam, title, sub, color, fn) {
    const keep = this.n; if (fn) fn(); this.obj('Auswahl', { pos: [0, -500, -500] }); await this.flush(); await this.m.call('screenshot', { maxWidth: 640, camera: { position: V(cam[0]), lookAt: V(cam[1]) } });
    const r = await this.m.call('capture_preview_image', {}); const s = JSON.stringify(r); const rel = (s.match(/Assets[^"]*?\.jpe?g/) || [])[0]; const guid = r.guid || r.asset?.guid || r.texture?.guid; if (!rel || !guid) throw new Error('Vorschau: ' + s.slice(0, 400));
    const src = path.join(process.env.USERPROFILE, 'AppData/LocalLow/Rebuilt Games/Pummel Party/WorkshopMods', this.name, rel.replaceAll('\\\\', '/')); const out = path.join(ASSETS, file + '.png');
    const p = spawnSync('python', [path.join(ASSETS, '../../tools/titel.py'), src, out, title, sub || '', color || '#ffcf33'], { encoding: 'utf8' }); if (p.status) throw new Error(p.stderr);
    await this.import(file); await this.m.call('set_mod_settings', { section: 'details', values: { previewImage: this.assets[file] } }); await this.m.call('remove_asset', { guid });
    for (let i = keep + 1; i <= this.n; i++) if (this.done['o' + i]) this.steps.push({ tool: 'delete_object', params: { guid: this.done['o' + i] } }); await this.flush();
  }
  async finish() { await this.flush(); const v = await this.m.call('validate_mod', {}); await this.m.call('save_mod', {}); return v; }
}
