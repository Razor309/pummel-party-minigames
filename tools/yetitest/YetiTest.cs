using System; using System.Collections; using System.Collections.Generic; using System.Globalization; using System.IO; using System.Linq; using System.Reflection; using UnityEngine;
// Testspieler ohne Tastatur: benutzt die Items des lokalen Spielers so, wie das Spiel es beim Tastendruck tut.
// Ordner C:/…/yetitest (Datei YetiTest.path neben hoehen.txt): hoehen.txt = Druckhoehen (Fuesse ueber Eis), ergebnis.txt = Messwerte
namespace Sideswipe
{
    public class SideswipeGame : MonoBehaviour { public static SideswipeGame Current => null; }
    public class Plugin : MonoBehaviour
    {
        const BindingFlags All = BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Static | BindingFlags.Instance;
        const string Dir = "@DIR@"; const float FallLine = 2.4f; /* yeti.params.json: weit.start.fallLine */ static readonly CultureInfo C = CultureInfo.InvariantCulture;
        List<float> _todo = new List<float>(); DateTime _seen; string _shots = ""; SimpleModPlayer _p; float _wait, _t0, _tHit, _hop; int _phase, _n; float _target, _apex; string _log = ""; Vector3 _hit; float _still; int _frame; bool _logged; bool _wasGround; float _lastX; Vector3 _lastV;
        static object Get(object o, string n) { for (var t = o.GetType(); t != null; t = t.BaseType) { var f = t.GetField(n, All | BindingFlags.DeclaredOnly); if (f != null) return f.GetValue(o); var q = t.GetProperty(n, All | BindingFlags.DeclaredOnly); if (q != null) return q.GetValue(o, null); } return null; }
        static object Call(object o, string n, params object[] a) { for (var t = o.GetType(); t != null; t = t.BaseType) { var m = t.GetMethods(All | BindingFlags.DeclaredOnly).FirstOrDefault(x => x.Name == n && x.GetParameters().Length == a.Length); if (m != null) return m.Invoke(o, a); } throw new Exception("fehlt: " + n); }
        void Write(string s) { File.AppendAllText(Path.Combine(Dir, "ergebnis.txt"), s + "\n"); }
        IList Items => (IList)Get(_p, "m_filoHeldItemStack");
        string Held => string.Join("+", Items.Cast<Component>().Select(i => i ? i.name.Replace("(Clone)", "") : "?").ToArray());
        void Press() { for (int i = Items.Count - 1; i >= 0; i--) { var it = Items[i]; Call(it, "UseItem", _p); if ((bool)Get(it, "HasLimitedUses") && (int)Call(it, "GetRemainingUses") <= 0) Call(_p, "BeginDropItem", it, false); } }
        void Update() { try { Step(); } catch (Exception e) { Debug.LogError("YetiTest " + e); enabled = false; Write("FEHLER " + e); } }
        void Step()
        {
            string f = Path.Combine(Dir, "hoehen.txt"); if (File.Exists(f) && File.GetLastWriteTimeUtc(f) != _seen) { _seen = File.GetLastWriteTimeUtc(f); var l = File.ReadAllLines(f); _todo = l[0].Split(' ').Where(x => x != "").Select(x => float.Parse(x, C)).ToList(); _shots = l.Length > 1 ? l[1] : ""; _phase = 0; _n = 0;
                // dritte Zeile: gedrosselte Bildrate, um langsame Rechner nachzustellen
                if (l.Length > 2 && l[2] != "") { QualitySettings.vSyncCount = 0; Application.targetFrameRate = int.Parse(l[2]); } else { var s = typeof(GameManager).Assembly.GetType("Settings"); QualitySettings.vSyncCount = Convert.ToInt32(s.GetProperty("VSyncCount", All).GetValue(null, null)); Application.targetFrameRate = (int)s.GetProperty("TargetFrameRate", All).GetValue(null, null); } /* sonst die Einstellung des Spielers */ if (_todo.Count == 0) Write($"Bildrate {Application.targetFrameRate} VSync {QualitySettings.vSyncCount}"); }
            if (_todo.Count == 0 && _phase == 0) return;
            var game = typeof(GameManager).GetProperty("Minigame", All).GetValue(null, null) as MonoBehaviour; if (!game) { _p = null; return; }
            if (!(bool)Get(game, "IsMinigameRunning"))
                for (int i = 0; i < (int)typeof(GameManager).GetProperty("PlayerCount", All).GetValue(null, null); i++) { var gp = typeof(GameManager).GetMethod("GetPlayerAt", All).Invoke(null, new object[] { i }); if ((bool)Get(gp, "IsLocalPlayer") && !(bool)Get(gp, "IsAI")) Call(game, "PlayerReady", Get(gp, "GlobalID")); }
            if (!_p) { _p = FindObjectsOfType<SimpleModPlayer>().FirstOrDefault(x => !(bool)Get(Get(x, "GamePlayer"), "IsAI")); _phase = 0; if (!_p) return; }
            if (!(bool)Get(game, "Playable")) { if (_phase > 1) { Write(_log + " | RUNDENENDE Phase " + _phase + " vx=" + ((Vector3)Get(Get(_p, "CharacterMover"), "Velocity")).x + " y=" + _p.transform.position.y + " x=" + _p.transform.position.x.ToString("0.0", C)); } _phase = 0; _wait = 0; return; }
            var pos = _p.transform.position; pos.y -= .83f; /* Fusspunkt */ var mover = Get(_p, "CharacterMover"); var v = (Vector3)Get(mover, "Velocity"); _frame++;
            if (_shots != "" && _n.ToString() == _shots.Split(' ')[0] && _phase > 0 && _frame % int.Parse(_shots.Split(' ')[1]) == 0) ScreenCapture.CaptureScreenshot(Path.Combine(Dir, $"b{_n}_{Time.frameCount:000000}.png"));
            switch (_phase)
            {
                case 0: _wait += Time.deltaTime; if (_wait > 1.2f && Items.Count > 0 && pos.y > 9) { _target = _todo[0]; _todo.RemoveAt(0); _log = $"{_target:0.00} start x={pos.x:0.00} y={pos.y:0.00} [{Held}]"; _phase = 1; _t0 = Time.time; _hop = 0; Press(); } break;
                case 1: if (v.x < .01f && pos.x > FallLine - .35f && _hop == 0) { _hop = Time.time - _t0; _log += $" | Falllinie x={pos.x:0.00} y={pos.y:0.0} t={_hop:0.00}"; }
                    if (pos.y <= _target && Items.Count > 0 && pos.x > FallLine - .35f) { _tHit = Time.time; _hit = pos; _log += $" | Druck x={pos.x:0.00} y={pos.y:0.00} vy={v.y:0.0} t={Time.time - _t0:0.00} [{Held}]"; Press(); _phase = 2; _logged = false; _apex = 0; _wasGround = false; }
                    else if (Time.time - _t0 > 3) { Write(_log + " | KEIN SCHLAG [" + Held + "] y=" + pos.y.ToString("0.0", C)); _phase = 4; _wait = 0; } break;
                case 2: if (!_logged && v != _lastV) _log += $" (x{pos.x:0.00} y{pos.y:0.00} v{v.x:0}/{v.y:0.0})"; // jeder Schritt durch das Schlagfenster
                    _apex = Mathf.Max(_apex, pos.y); if (_logged && _lastV.y < -.3f && v.y > _lastV.y + 1f) _log += $" <{(pos.x - FallLine) / .4575f:0}m y{pos.y:0.00} {_lastV.x:0}/{_lastV.y:0.0} zu {v.x:0}/{v.y:0.0}>"; _lastV = v; if (!_logged && Time.time - _tHit > .09f) { _logged = true; _log += $" | Abflug v=({v.x:0.0},{v.y:0.0}) y={pos.y:0.00} [{Held}]"; }
                    if (!_wasGround && _logged && pos.y < .6f) { _wasGround = true; _log += $" | 1. Landung {(pos.x - FallLine) / .4575f:0} m"; }
                    _still = Mathf.Abs(pos.x - _lastX) < .002f && pos.y < .6f ? _still + Time.deltaTime : 0; _lastX = pos.x; if (_still > .3f) { Write(string.Format(C, "{0} | hoch {1:0.0} | WEITE {2:0} m nach {3:0.0} s z={4:0.0} Punkte {5} [{6}]", _log, _apex, (pos.x - FallLine) / .4575f, Time.time - _tHit, pos.z, Get(Get(_p, "GamePlayer"), "MinigameScore") ?? Get(_p, "Score"), Held)); _phase = 4; _wait = 0; _n++; } break;
                case 4: if (File.Exists(Path.Combine(Dir, "zurueck")) && (_wait += Time.deltaTime) > .5f) Again(); break;
            }
        }
        // Dauerlauf: ohne auf die naechste Runde zu warten zurueck auf die Klippe
        void Again()
        {
            foreach (var t in FindObjectsOfType<ModTrigger>()) ((IList)Get(t, "m_activatedPlayers")).Clear();
            var c = _p.GetComponent<CharacterController>(); c.enabled = false; _p.transform.position = new Vector3(-1.8f, 12.95f, -10.5f + 3 * (_n % 8)) /* Bahnen reihum */; c.enabled = true; Call(_p, "SetCustomGravity", new Vector3(0, -9.81f, 0)); Call(_p, "FireFirstSpawnEvent"); _phase = 0; _wait = 0;
        }
    }
}
