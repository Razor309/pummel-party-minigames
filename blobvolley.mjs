// Baut MCP_Blob_Volley: fast leere Minigame-Mod, Feld, Blobs und Ball kommen aus dem Plugin (plugins/blobvolley-plugin/). node blobvolley.mjs
import { connect } from './lib/pmcp.mjs'; import { Builder } from './lib/build.mjs';
const m = await connect(); const t0 = Date.now();
try {
  const b = await new Builder(m).open('MCP_Blob_Volley');
  // Unsichtbarer Boden: nur damit die Figuren stehen, bis das Plugin sie führt
  const g = b.obj('Boden', { pos: [0, -.5, 0] }); b.comp(g, 'ModBoxCollider', { size: { x: 60, y: 1, z: 12 } });
  b.spawns(Array.from({ length: 8 }, (_, i) => ({ pos: [(i % 2 ? 1 : -1) * (2 + (i >> 1) * 1.6), .05, 0], rot: [0, i % 2 ? -90 : 90, 0] })));
  // Das Plugin beendet die Runde selbst (7 Punkte oder 2 Minuten). Der Timer ist nur die Sicherung, falls es fehlt.
  b.settings('minigameSettings', { NumberOfRounds: 1, EndConditions: 'Timer', PlacementCondition: 'MostPoints', ShowPlayerScore: true }); b.settings('minigameSettings', { RoundDuration: 150 });
  b.settings('playerSettings', { ChosenPlayerType: 'TopDown', canJump: true, canPunch: false, respawnEnabled: false, useHealth: false }); b.settings('playerSettings', { topDownCameraMode: 'Static', topDownCameraDistance: 24, topDownCameraViewAngle: 0, topDownCameraPositionOffset: { x: 0, y: 4, z: 0 } });
  b.settings('lighting', { preset: 'Evening' }); b.settings('music', { MusicVolume: 0 });      // wie im Original keine Musik, das Meer kommt aus dem Plugin
  b.settings('details', { description: 'Spiele den Ball auf den Boden der anderen Seite, um Punkte zu sammeln. Dein Team darf ihn höchstens dreimal berühren. Triff ihn im Sprung von oben, um zu schmettern! Sei vorsichtig – lange Ballwechsel werden immer schneller. Das Team, das zuerst sieben Punkte hat oder am Ende führt, gewinnt.\n<color=yellow>Halte die Sprungtaste, um höher zu springen. Jeder Spieler braucht das Blob-Volley-Plugin in derselben Version.</color>' });
  // Vorschaubild: gerechnet mit plugins/blobvolley-plugin/vorschau.sh aus den Bildern des Plugins
  if (b.file('vorschau_blobvolley')) { await b.import('vorschau_blobvolley'); b.settings('details', { previewImage: b.assets.vorschau_blobvolley }); } else console.log('Hinweis: noch kein Vorschaubild (assets/out/vorschau_blobvolley.png)');
  const v = await b.finish(); console.log('MCP_Blob_Volley gebaut in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(v).slice(0, 500));
} catch (e) { console.error('FEHLER', e.message); process.exitCode = 1; } finally { m.close(); }
