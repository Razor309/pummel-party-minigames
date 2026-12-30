using System; using System.Collections; using System.Collections.Generic; using System.Globalization; using System.IO; using System.Linq; using System.Reflection; using System.Text;
using BepInEx; using HarmonyLib; using UnityEngine;

/// <summary>Nur Entwicklung, nie weitergeben. Steuert zwei Spiele auf einem PC ueber Dateien. Ohne die Umgebungsvariable ONLINETEST_DIR tut es nichts.
/// befehl.txt (eine Zeile je Befehl) hinein; antwort.txt und spur.txt (10 Messungen je Sekunde, UTC in ms) heraus.</summary>
[BepInPlugin("freizeit.onlinetest", "OnlineTest", "1.0.0")]
public sealed class OnlineTest : BaseUnityPlugin
{
    const BindingFlags All = BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Static | BindingFlags.Instance;
    static readonly CultureInfo C = CultureInfo.InvariantCulture;
    static readonly Assembly Game = typeof(GameManager).Assembly;
    static string _dir; static List<TMPro.TMP_Text> _anl; static bool _input; static System.Random _rnd = new System.Random(); static readonly Dictionary<int, Hand> _hands = new Dictionary<int, Hand>();
    DateTime _seen; float _nextCmd, _nextTrace, _nextFind, _nextReady; StreamWriter _trace; List<SimpleModPlayer> _players = new List<SimpleModPlayer>(); bool _autoReady = true; static string _last = ""; float _worst; int _errors; double _sum; int _count; float _peak, _nextLoud; readonly float[] _buf = new float[1024];

    sealed class Hand { public float X, Y, Until; public bool[] Down = new bool[3]; public int Frame; public bool[] Was = new bool[3]; }

    void Awake()
    {
        _dir = Environment.GetEnvironmentVariable("ONLINETEST_DIR"); if (string.IsNullOrEmpty(_dir)) { enabled = false; return; }
        Directory.CreateDirectory(_dir); _trace = new StreamWriter(Path.Combine(_dir, "spur.txt"), false) { AutoFlush = true }; File.WriteAllText(Path.Combine(_dir, "antwort.txt"), "");
        var f = Path.Combine(_dir, "befehl.txt"); if (File.Exists(f)) _seen = File.GetLastWriteTimeUtc(f);
        Application.runInBackground = true; Application.logMessageReceived += (m, s, t) => { if (t == LogType.Exception) { _errors++; Say("AUSNAHME " + m + " | " + s.Split('\n')[0]); } };
        var h = new Harmony("freizeit.onlinetest"); var p = typeof(Rewired.Player);
        h.Patch(p.GetMethod("GetAxis", new[] { typeof(int) }), postfix: new HarmonyMethod(typeof(OnlineTest), nameof(Axis)));
        h.Patch(p.GetMethod("GetAxisRaw", new[] { typeof(int) }), postfix: new HarmonyMethod(typeof(OnlineTest), nameof(Axis)));
        h.Patch(p.GetMethod("GetButton", new[] { typeof(int) }), postfix: new HarmonyMethod(typeof(OnlineTest), nameof(Button)));
        h.Patch(p.GetMethod("GetButtonDown", new[] { typeof(int) }), postfix: new HarmonyMethod(typeof(OnlineTest), nameof(ButtonDown)));
        // Schutz fuer das Konto: keine Steam-Erfolge, keine Kronen und Pokale, nichts freischalten
        foreach (var n in new[] { "PlatformAchievementManager.TriggerAchievement", "UnlocksManager.AddMinigameWin", "UnlocksManager.AddTrophy", "UnlocksManager.SaveUnlocks" })
            foreach (var m in Game.GetType(n.Split('.')[0]).GetMethods(All | BindingFlags.DeclaredOnly).Where(q => q.Name == n.Split('.')[1])) { h.Patch(m, prefix: new HarmonyMethod(typeof(OnlineTest), nameof(Block))); Say("gesperrt " + n); }
        foreach (var m in typeof(Rewired.Keyboard).GetMethods(BindingFlags.Public | BindingFlags.Instance).Where(q => q.Name == "GetKey" && q.GetParameters().Length == 1 && q.GetParameters()[0].ParameterType == typeof(KeyCode))) h.Patch(m, postfix: new HarmonyMethod(typeof(OnlineTest), nameof(Key)));
        Say("bereit");
    }

    // Tastatur: Richtung wie beim Stick, dazu die Tasten, die unsere Plugins kennen, jede mit eigenem Takt
    static readonly Hand Board = new Hand(); static readonly Dictionary<KeyCode, float> Next = new Dictionary<KeyCode, float>(); static readonly HashSet<KeyCode> Held = new HashSet<KeyCode>();
    static void Key(KeyCode __0, ref bool __result)
    {
        if (!InGame) return; Step(Board);
        switch (__0)
        {
            case KeyCode.A: __result = Board.X < -.3f; return; case KeyCode.D: __result = Board.X > .3f; return; case KeyCode.W: __result = Board.Y > .3f; return; case KeyCode.S: __result = Board.Y < -.3f; return;
            case KeyCode.Space: case KeyCode.J: case KeyCode.K: case KeyCode.L: case KeyCode.I: case KeyCode.LeftShift: case KeyCode.V: case KeyCode.X:
                if (!Next.TryGetValue(__0, out var t) || Time.time > t) { bool on = !Held.Contains(__0) && _rnd.Next(3) > 0; if (on) Held.Add(__0); else Held.Remove(__0); Next[__0] = Time.time + (on ? .08f + (float)_rnd.NextDouble() * .3f : .15f + (float)_rnd.NextDouble() * (__0 == KeyCode.Space || __0 == KeyCode.J ? .5f : 2)); }
                __result = Held.Contains(__0); return;
            default: __result = false; return;
        }
    }

    static bool Block() => false;
    static bool InGame { get { var m = GameManager.Minigame; return _input && m != null && m.IsMinigameRunning; } }
    static Hand Of(Rewired.Player p)
    {
        if (!_hands.TryGetValue(p.id, out var h)) _hands[p.id] = h = new Hand();
        Step(h); return h;
    }
    static void Step(Hand h)
    {
        if (h.Frame == Time.frameCount) return; h.Frame = Time.frameCount; h.Was = (bool[])h.Down.Clone();
        if (Time.time > h.Until) { h.Until = Time.time + .15f + (float)_rnd.NextDouble() * .7f; double a = _rnd.NextDouble() * Math.PI * 2; bool go = _rnd.Next(6) > 0; h.X = go ? (float)Math.Cos(a) : 0; h.Y = go ? (float)Math.Sin(a) : 0; if (_race && _rnd.Next(8) > 0) { h.X = 1; h.Y = 0; } h.Down[0] = _rnd.Next(3) == 0; h.Down[1] = _rnd.Next(2) == 0; h.Down[2] = _rnd.Next(5) == 0; }
    }
    static bool _race => _last.Contains("Farbflucht");
    static int Which(int a) => a == InputActions.MinigameJump ? 0 : a == InputActions.UseItemShoot ? 1 : _aim && a == InputActions.DropHeldItem ? 2 : -1;
    static bool _aim => _last.Contains("Moorhuhn"); // schwenkt um die Mitte und laedt ab und zu nach
    static void Axis(Rewired.Player __instance, int __0, ref float __result) { if (!InGame) return; if (__0 == InputActions.Horizontal) __result = Of(__instance).X; else if (__0 == InputActions.Vertical) __result = Of(__instance).Y; else if (_aim && __0 == InputActions.ThirdPersonLookHorizontal) __result = .5f * Mathf.Cos(Time.time * 1.7f); else if (_aim && __0 == InputActions.ThirdPersonLookVertical) __result = .15f * Mathf.Cos(Time.time * 2.9f); }
    static void Button(Rewired.Player __instance, int __0, ref bool __result) { if (!InGame) return; int w = Which(__0); if (w >= 0) __result = Of(__instance).Down[w]; }
    static void ButtonDown(Rewired.Player __instance, int __0, ref bool __result) { if (!InGame) return; int w = Which(__0); if (w >= 0) { var h = Of(__instance); __result = h.Down[w] && !h.Was[w]; } }

    static void Say(string s) { try { File.AppendAllText(Path.Combine(_dir, "antwort.txt"), DateTime.UtcNow.ToString("HH:mm:ss.fff ") + s + "\n"); } catch { } }
    static object Get(object o, Type t, string n) { for (; t != null; t = t.BaseType) { var f = t.GetField(n, All | BindingFlags.DeclaredOnly); if (f != null) return f.GetValue(o); var q = t.GetProperty(n, All | BindingFlags.DeclaredOnly); if (q != null) return q.GetValue(o, null); var m = t.GetMethods(All | BindingFlags.DeclaredOnly).FirstOrDefault(x => x.Name == n && x.GetParameters().Length == 0); if (m != null) return m.Invoke(o, null); } throw new Exception("fehlt: " + n); }
    static object Get(object o, string n) => Get(o, o.GetType(), n);
    static object Path_(string s) { var a = s.Split('.'); var t = AppDomain.CurrentDomain.GetAssemblies().Select(x => x.GetType(a[0].Replace('/', '.'))).First(x => x != null); object o = null; if (typeof(UnityEngine.Object).IsAssignableFrom(t) && a.Length > 1 && !t.GetMember(a[1], BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic).Any()) o = FindObjectOfType(t); for (int i = 1; i < a.Length; i++) { o = Get(o, i == 1 ? t : o.GetType(), a[i]); if (o == null) return null; } return o; }
    static object Call(object o, Type t, string n, params string[] a) { for (; t != null; t = t.BaseType) foreach (var m in t.GetMethods(All | BindingFlags.DeclaredOnly).Where(x => x.Name == n && x.GetParameters().Length == a.Length)) { object[] v; try { v = m.GetParameters().Select((p, i) => a[i] == "null" ? null : p.ParameterType.IsEnum ? Enum.Parse(p.ParameterType, a[i]) : Convert.ChangeType(a[i], p.ParameterType, C)).ToArray(); } catch { continue; } return m.Invoke(o, v); } throw new Exception("fehlt: " + n); }
    static string Text(object o) => o == null ? "null" : o is string s ? s : o is IEnumerable e ? "[" + string.Join(", ", e.Cast<object>().Take(60).Select(x => x + "").ToArray()) + "]" : o.ToString();

    void Update()
    {
        _worst = Mathf.Max(_worst, Time.unscaledDeltaTime); Loud();
        try
        {
            if (Time.unscaledTime > _nextCmd) { _nextCmd = Time.unscaledTime + .2f; var f = Path.Combine(_dir, "befehl.txt"); if (File.Exists(f) && File.GetLastWriteTimeUtc(f) != _seen) { _seen = File.GetLastWriteTimeUtc(f); StartCoroutine(Run(File.ReadAllLines(f))); } }
            if (Time.unscaledTime > _nextTrace) { _nextTrace = Time.unscaledTime + .1f; Trace(); }
            if (_autoReady && Time.unscaledTime > _nextReady) { _nextReady = Time.unscaledTime + 1; Ready(); }
        }
        catch (Exception e) { Say("FEHLER " + e.Message + " " + e.StackTrace?.Split('\n')[0]); }
    }

    // Lautstaerke am Ohr: Effektivwert und Spitze je Sekunde
    void Loud()
    {
        for (int c = 0; c < 2; c++) { AudioListener.GetOutputData(_buf, c); foreach (var s in _buf) { _sum += s * s; _peak = Mathf.Max(_peak, Mathf.Abs(s)); } _count += _buf.Length; }
        if (Time.unscaledTime < _nextLoud) return; _nextLoud = Time.unscaledTime + 1; var m = GameManager.Minigame;
        File.AppendAllText(Path.Combine(_dir, "laut.txt"), string.Format(C, "{0}|{1}|{2}|{3:0.00000}|{4:0.000}\n", Ms(), _last, m == null ? "-" : Get(m, "State"), Math.Sqrt(_sum / Math.Max(1, _count)), _peak)); _sum = 0; _count = 0; _peak = 0;
    }

    void Ready()
    {
        var m = GameManager.Minigame; if (m == null || m.IsMinigameRunning) return;
        for (int i = 0; i < GameManager.PlayerCount; i++) { var g = GameManager.GetPlayerAt(i); if (g.IsLocalPlayer && !g.IsAI) Call(m, m.GetType(), "PlayerReady", g.GlobalID.ToString()); }
    }

    void Trace()
    {
        var m = GameManager.Minigame; if (m == null) { if (_last != "") { _last = ""; _trace.WriteLine($"{Ms()}|-"); } return; }
        if (Time.unscaledTime > _nextFind) { _nextFind = Time.unscaledTime + .5f; _players = FindObjectsOfType<SimpleModPlayer>().ToList(); }
        var def = GameManager.CurrentMinigameDef; _last = def ? def.GetName() : "?"; var b = new StringBuilder();
        b.Append(string.Format(C, "{0}|{1}|{2}|{3:0.0}|{4:0}", Ms(), _last, Get(m, "State"), m.TimeRemaining, _worst * 1000)); _worst = 0;
        foreach (var p in _players) { if (!p) continue; var g = p.GamePlayer; if (g == null) continue; var v = p.transform.position; b.Append(string.Format(C, "|{0},{1}{2},{3},{4},{5:0.00},{6:0.00},{7:0.00}", g.GlobalID, p.IsOwner ? "E" : "F", g.IsAI ? "B" : "M", p.IsDead ? 0 : 1, Get(p, "Score"), v.x, v.y, v.z)); }
        _trace.WriteLine(b);
    }
    static long Ms() => DateTime.UtcNow.Ticks / 10000 % 100000000;

    IEnumerator Run(string[] lines)
    {
        foreach (var line in lines)
        {
            var a = line.Trim().Split(' '); if (a[0] == "") continue;
            if (a[0] == "warte") { yield return new WaitForSecondsRealtime(float.Parse(a[1], C)); continue; }
            string r = "ok"; try { r = Do(a, line) ?? "ok"; } catch (Exception e) { r = "FEHLER " + (e.InnerException ?? e); }
            Say(line + " => " + r);
        }
    }

    string Do(string[] a, string line)
    {
        string rest = line.Trim().Length > a[0].Length ? line.Trim().Substring(a[0].Length + 1) : "";
        switch (a[0])
        {
            case "bild": ScreenCapture.CaptureScreenshot(Path.Combine(_dir, a[1] + ".png")); return null;
            case "eingabe": _input = a[1] == "an"; return null;
            case "bereit": _autoReady = a[1] == "an"; return null;
            case "zeig": return Text(Path_(a[1]));
            case "ruf": { int k = a[1].LastIndexOf('.'); var pre = a[1].Substring(0, k); var args = a.Skip(2).ToArray(); if (pre.Contains(".")) { var o = Path_(pre); return Text(Call(o, o.GetType(), a[1].Substring(k + 1), args)); } var t = Game.GetType(pre); object self = typeof(UnityEngine.Object).IsAssignableFrom(t) ? (object)FindObjectOfType(t) : null; return Text(Call(self, t, a[1].Substring(k + 1), args)); }
            case "beitreten": { var ui = GameManager.MainMenuUIController; Call(ui, ui.GetType(), "OnJoinUI", "false", "false"); var t = Game.GetType("ZP.Net.NetGameClient") ?? AppDomain.CurrentDomain.GetAssemblies().Select(q => q.GetType("ZP.Net.NetGameClient")).First(q => q != null); // eigener Port, damit Host und Gast sich nicht stoeren
                return Text(Call(null, t, "Start", "15000")) + " " + Text(Call(null, t, "Connect", a[1], a[2])); }
            case "liste": return string.Join("; ", GameManager.GetMinigameList().Select(d => $"{d.GetName()}[{d.MinigameID}{(d.GetIsActive() ? " an" : "")}]").ToArray());
            case "nur": { var want = rest.Split(';').Select(s => s.Trim()).ToArray(); var map = (Dictionary<ulong, bool>)Get(GameManager.RulesetManager.ActiveRuleset.Minigames, "m_minigameEnabledMap"); /* nur im Speicher, wird nicht gespeichert */
                foreach (var d in GameManager.GetMinigameList()) map[d.MinigameID] = want.Contains(d.GetName()) || want.Contains(d.MinigameID.ToString()); GameManager.SelectPossibleMinigamesThisGame(); return Text(Path_("GameManager.m_possibleMinigameIDs")); }
            case "spiele": { var d = GameManager.GetMinigameList().First(x => x.GetName() == rest || x.MinigameID.ToString() == rest); typeof(GameManager).GetField("forcedNextMinigame", All).SetValue(null, d); return "als Naechstes " + d.GetName(); }
            case "anzeige": { /* Text im offenen Anleitungsbildschirm austauschen, um den Platz zu pruefen: anzeige <Datei> */ var alt = _anl = _anl != null && _anl.Count > 0 && _anl.All(q => q && q.isActiveAndEnabled) ? _anl : Resources.FindObjectsOfTypeAll<TMPro.TMP_Text>().Where(q => q.isActiveAndEnabled && q.text != null && q.text.Contains("Plugin in derselben Version")).ToList(); foreach (var q in alt) { q.text = File.ReadAllText(Path.Combine(_dir, a[1])); q.ForceMeshUpdate(); } return alt.Count + " Felder, Zeilen " + string.Join(",", alt.Select(q => q.textInfo.lineCount + "").ToArray()); }
            case "erfolge": { /* nur lesen: erreichte Steam-Erfolge mit Zeitpunkt (UTC) */ var t = AppDomain.CurrentDomain.GetAssemblies().Select(q => q.GetType("Steamworks.SteamUserStats")).First(q => q != null); uint n = (uint)t.GetMethod("GetNumAchievements").Invoke(null, null); var l = new List<string>();
                for (uint i = 0; i < n; i++) { var name = (string)t.GetMethod("GetAchievementName").Invoke(null, new object[] { i }); var v = new object[] { name, false, 0u }; t.GetMethod("GetAchievementAndUnlockTime").Invoke(null, v); if ((bool)v[1]) l.Add(new DateTime(1970, 1, 1).AddSeconds((uint)v[2]).ToString("yyyy-MM-dd HH:mm ") + name); }
                l.Sort(); return n + " insgesamt, " + l.Count + " erreicht, zuletzt: " + string.Join("; ", l.Skip(Math.Max(0, l.Count - 8)).ToArray()); }
            case "fehler": return _errors + "";
        }
        return "unbekannt";
    }
}
