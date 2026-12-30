// Prüft MCP_Waffenleiter ohne Spiel: node tools/gungame-pruefen.mjs. Baut beide Fassungen im Trockenlauf und gleicht den Mod mit dem Plugin ab.
// Mit IL=<Pfad zu spielcode-il.txt> prüft der Trockenlauf auch die Feldnamen gegen den Spielcode.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const HIER = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'gungame-')); let fehler = 0;
const p = (name, ok, wert = '') => { console.log(ok ? 'ok    ' : 'FEHLER', name + (wert === '' ? '' : ': ' + wert)); if (!ok) fehler++; };
const lies = f => fs.readFileSync(path.join(HIER, 'plugins/gungame-plugin/src', f), 'utf8'), zahl = (t, n) => +t.match(new RegExp(`\\b${n} = (-?[\\d.]+)f?;`))[1];
const bau = arg => new Promise(ok => { const bericht = path.join(TMP, (arg || 'spiel') + '.json'); let aus = ''; const k = spawn(process.execPath, ['gungame.mjs', ...(arg ? [arg] : [])], { cwd: HIER, env: { ...process.env, TROCKEN: '1', BERICHT: bericht } }); k.stdout.on('data', d => aus += d); k.stderr.on('data', d => aus += d); k.on('close', code => ok({ code, aus: aus.trim(), b: code ? null : JSON.parse(fs.readFileSync(bericht)) })); });
const [spiel, stand] = await Promise.all([bau(), bau('test')]), T = lies('Core/Tuning.cs'), G = lies('Plugin/Game.cs'), PL = lies('Plugin/Plugin.cs');
for (const [n, r] of [['Spielfassung', spiel], ['Prüfstand', stand]]) p(n + ' baut im Trockenlauf', !r.code, r.aus.slice(0, 260));
if (!fehler) for (const [n, { b }] of [['Spiel', spiel], ['Prüfstand', stand]]) {
  const st = b.objekte.filter(o => o.comp.ModTrigger), such = G.match(/StartsWith\("(\w+ )" \+ i\)/)[1], S = b.settings, top = +lies('Core/Ladder.cs').match(/Top = (\d+)/)[1];
  p(n + ': sieben Ausgabestellen heißen, wie das Plugin sie sucht', st.length === top && st.every((o, i) => o.name === such + (i + 1)), st.map(o => o.name).join(', '));
  p(n + ': jede gibt genau eine eigene Waffe an Source', st.every(o => { const a = o.comp.ModTrigger.acts.OnEnterActions; return a.length === 1 && a[0].type === 'GiveMinigameItem' && a[0].z === 'Source'; }) && new Set(st.map(o => o.comp.ModTrigger.acts.OnEnterActions[0].p.m_item)).size === top);
  p(n + ': Ausgabestellen weit unter dem Hof', st.every(o => o.pos.y < -20));
  p(n + ': Punkte zum Sieg = sieben Waffen und vier mit zweitem Kill', S.minigameSettings.PointsToWin === top + 4 && S.minigameSettings.PlacementCondition === 'MostPoints', S.minigameSettings.PointsToWin);
  p(n + ': niemand außer dem Plugin vergibt Punkte oder Waffen', !Object.values(b.spieler).flat().length);
  p(n + ': Faust aus, Stich und goldenes Messer töten sofort', S.playerSettings.canPunch === false && zahl(T, 'StabDamage') >= S.playerSettings.health && zahl(T, 'GoldDamage') >= S.playerSettings.health, S.playerSettings.health + ' Leben');
  p(n + ': Lauftempo wie im Plugin', S.playerSettings.movementSpeed === zahl(T, 'WalkSpeed'), S.playerSettings.movementSpeed);
}
const P = JSON.parse(fs.readFileSync(path.join(HIER, 'gungame.params.json'))), name = PL.match(/"ModName", "(\w+)"/)[1];
p('Plugin greift bei beiden Mods', P.modName.startsWith(name) && P.testName.startsWith(name), name);
p('Stufe steht als ItemPickupPriority an der Waffe', /ItemPickupPriority: i \+ 1/.test(fs.readFileSync(path.join(HIER, 'gungame.mjs'), 'utf8')) && /item\.ItemPickupPriority >= 1/.test(G));
p('gleiche Version überall', PL.match(/"Waffenleiter", "([\d.]+)"/)[1] === lies('Plugin/GunGame.Plugin.csproj').match(/<Version>([\d.]+)/)[1], PL.match(/"Waffenleiter", "([\d.]+)"/)[1]);
fs.rmSync(TMP, { recursive: true, force: true }); console.log(fehler ? fehler + ' Fehler' : 'Mod und Plugin passen zusammen.'); process.exitCode = fehler ? 1 : 0;
