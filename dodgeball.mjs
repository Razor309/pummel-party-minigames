// Baut MCP_Dodgeball: Halle, Startplätze und Runden. Rakete, Kamera, Bots und Zurückschlagen kommen aus dem Plugin (plugins/dodgeball-plugin/).
// node dodgeball.mjs   TROCKEN=1: nur prüfen, ohne Spiel. Modelle: python assets/make_dodgeball.py
import { Builder, PROPS, rgb } from './lib/build.mjs';
const { connect } = await import(process.env.TROCKEN ? './tools/chamber-trocken.mjs' : './lib/pmcp.mjs');
const HALF = 21, HIGH = 12, REACH = 18.4, SIDE = 2 * Math.tan(Math.PI / 8);   // wie Arena.cs im Plugin. Spieler kommen mit ihrer Mitte bis 18, dahinter braucht die Kamera Platz
const m = await connect(), t0 = Date.now();
try {
  const b = await new Builder(m).open('MCP_Dodgeball'), A = await b.import('db_linien', 'db_fugen', 'db_leisten', 'db_lampen');
  const flat = (name, hex, gloss = .15) => b.material(name, { _Color: rgb(hex), _Glossiness: gloss, _Metallic: 0 });
  const glow = (name, hex, power) => { const c = rgb(hex); return b.material(name, { _Color: c, Emission: true, _EmissionColor: { r: c.r * power, g: c.g * power, b: c.b * power }, _Glossiness: 0 }); };
  // Im Bild gilt: Farbe mal Licht. So kommen Boden (etwa 54 von 255) und Wände (etwa 68) auf die Helligkeit des Originals
  const floor = await flat('boden', '#474746', .3), wall = await flat('wand', '#656a6e'), ceiling = await flat('decke', '#4c5054'), dark = await flat('fugen', '#383838'), trim = await flat('leisten', '#484b4f'), line = await glow('linien', '#8f979c', .25), lamp = await glow('lampen', '#e9f0ff', 1.6);
  const cube = (name, pos, scale, mat, yaw = 0) => b.obj(name, { prop: PROPS.cube, pos, scale, rot: [0, yaw, 0], mat, col: 'None' });
  const solid = (name, pos, size, yaw = 0) => { const g = b.obj(name, { pos, rot: [0, yaw, 0] }); b.comp(g, 'ModBoxCollider', { size: { x: size[0], y: size[1], z: size[2] } }); };

  cube('Boden', [0, -.25, 0], [HALF * 2 + 2, .5, HALF * 2 + 2], floor); cube('Decke', [0, HIGH + .25, 0], [HALF * 2 + 2, .5, HALF * 2 + 2], ceiling);
  solid('Boden fest', [0, -.5, 0], [HALF * 2 + 2, 1, HALF * 2 + 2]);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, at = (r, y) => [r * Math.sin(a), y, r * Math.cos(a)];
    cube('Wand', at(HALF + .25, HIGH / 2), [HALF * SIDE + .4, HIGH, .5], wall, i * 45);
    solid('Laufgrenze', at(REACH + .5, HIGH / 2), [(REACH + 1) * SIDE + .4, HIGH, 1], i * 45);
  }
  for (const [name, prop, mat] of [['Linien', 'db_linien', line], ['Fugen', 'db_fugen', dark], ['Leisten', 'db_leisten', trim], ['Lampen', 'db_lampen', lamp]]) b.obj(name, { prop: A[prop], mat, col: 'None', shadow: 'Off' });

  // Im Kreis mit Blick zur Mitte. Die Reihenfolge stellt auch wenige Spieler möglichst weit auseinander
  b.spawns([0, 180, 90, 270, 45, 225, 135, 315].map(w => { const a = w * Math.PI / 180; return { pos: [15 * Math.sin(a), .05, 15 * Math.cos(a)], rot: [0, (w + 180) % 360, 0] }; }));
  const light = (pos, range, intensity) => { const l = b.obj('Licht', { kind: 'pointLight', pos }); b.set(l, 'ModLight', { range, intensity, color: rgb('#e6eeff') }); };
  light([0, 9.5, 0], 34, 1.4); for (const w of [45, 135, 225, 315]) light([11 * Math.sin(w * Math.PI / 180), 9.5, 11 * Math.cos(w * Math.PI / 180)], 24, 1.2);
  b.settings('lighting', { preset: 'Custom' }); b.settings('lighting', { globalLightEnabled: false, ambientMode: 'Color' });
  b.settings('lighting', { ambientSkyColor: rgb('#7c7f86'), topColor: rgb('#101114'), horizonColor: rgb('#101114'), groundColor: rgb('#101114') });

  b.settings('minigameSettings', { NumberOfRounds: 3, EndConditions: 'Timer, RemainingPlayersAlive', PlacementCondition: 'LastManStanding', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: 90, MinPlayersAlive: 1 });
  // Lauftempo setzt das Plugin. Sprung nach dem Original: 289 HU/s hoch, Schwerkraft 800 HU/s²
  b.settings('playerSettings', { ChosenPlayerType: 'ThirdPerson', movementSpeed: 6.4, playerGravity: 17, canJump: true, canPunch: false, respawnEnabled: false, useHealth: false }); b.settings('playerSettings', { jumpSpeed: 6.2, jumpCount: 1 });
  b.settings('details', { description: 'Dodgeball: Eine zielsuchende Rakete jagt einen von euch. Schlag sie im richtigen Moment zurück, dann jagt sie den Nächsten, und zwar schneller. Wer getroffen wird, ist raus. Der Letzte gewinnt die Runde.\nSchau nach dem Schlag schnell zur Seite oder nach oben: Dann fliegt die Rakete einen Bogen, und der Gegner drückt zu früh.\nMaus: zielen, linke oder rechte Taste zurückschlagen. WASD laufen, Leertaste springen.\nController: rechter Stick zielen, RT oder RB zurückschlagen, linker Stick laufen, A springen.\nNach jedem Schlag, auch daneben, 0,75 Sekunden Pause.\nACHTUNG: Jeder Mitspieler braucht das Dodgeball-Plugin in derselben Version.' });
  // Vorschaubild: gerechnet mit plugins/dodgeball-plugin/vorschau.py
  if (b.file('vorschau_dodgeball')) { await b.import('vorschau_dodgeball'); b.settings('details', { previewImage: b.assets.vorschau_dodgeball }); } else console.log('Hinweis: noch kein Vorschaubild (assets/out/vorschau_dodgeball.png)');
  const v = await b.finish(); console.log('MCP_Dodgeball gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 500));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
