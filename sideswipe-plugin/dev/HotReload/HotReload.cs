using System;
using System.Collections;
using System.IO;
using System.Linq;
using System.Reflection;
using BepInEx;
using HarmonyLib;
using UnityEngine;

/// <summary>Only for development, never hand it out: loads the plugin again whenever it was rebuilt, without restarting the game.
/// Reads from the folder in the file HotReload.path next to this DLL: neu.dll (the plugin) and befehl.txt (one command per line).</summary>
[BepInPlugin("freizeit.autoball.hotreload", "Autoball HotReload", "1.0.0")]
public sealed class HotReload : BaseUnityPlugin
{
    const BindingFlags All = BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Static | BindingFlags.Instance;
    string _dir; DateTime _seen, _command; float _next; Component _plugin; Assembly _asm; GameObject _host;

    void Awake()
    {
        _dir = File.ReadAllText(Path.Combine(Path.GetDirectoryName(Info.Location), "HotReload.path")).Trim();
        _host = new GameObject("Autoball HotReload"); DontDestroyOnLoad(_host); _host.hideFlags = HideFlags.HideAndDontSave;
        Check();
    }

    void Update() { if (Time.unscaledTime > _next) { _next = Time.unscaledTime + 0.4f; try { Check(); } catch (Exception e) { Logger.LogError(e); } } }

    void Check()
    {
        string dll = Path.Combine(_dir, "neu.dll"), cmd = Path.Combine(_dir, "befehl.txt");
        if (File.Exists(dll) && File.GetLastWriteTimeUtc(dll) != _seen) { _seen = File.GetLastWriteTimeUtc(dll); Load(File.ReadAllBytes(dll)); }
        if (!File.Exists(cmd) || File.GetLastWriteTimeUtc(cmd) == _command) return;
        bool first = _command == default; _command = File.GetLastWriteTimeUtc(cmd);
        if (!first) StartCoroutine(Run(File.ReadAllLines(cmd)));
    }

    object Game => _asm?.GetType("Sideswipe.SideswipeGame").GetProperty("Current", All).GetValue(null);

    void Load(byte[] bytes)
    {
        if (Game is MonoBehaviour g && g != null) DestroyImmediate(g);
        Harmony.UnpatchID("freizeit.sideswipe");
        if (_plugin != null) DestroyImmediate(_plugin);
        _asm = Assembly.Load(bytes);
        _plugin = _host.AddComponent(_asm.GetType("Sideswipe.Plugin"));
        Logger.LogInfo("HotReload: geladen " + _asm.GetName().Name);
    }

    IEnumerator Run(string[] lines)
    {
        foreach (string line in lines)
        {
            var a = line.Split(' '); object g = Game;
            if (a[0] == "zeit") Time.timeScale = float.Parse(a[1], System.Globalization.CultureInfo.InvariantCulture);
            else if (a[0] == "warte") yield return new WaitForSecondsRealtime(float.Parse(a[1], System.Globalization.CultureInfo.InvariantCulture));
            else if (a[0] == "film")          // film <name> <pictures> <seconds between them>
                for (int i = 0; i < int.Parse(a[2]); i++) { ScreenCapture.CaptureScreenshot(Path.Combine(_dir, $"{a[1]}_{i:00}.png")); yield return new WaitForSecondsRealtime(float.Parse(a[3], System.Globalization.CultureInfo.InvariantCulture)); }
            else if (a[0] == "ruf" && g != null)   // ruf <method> <arguments>: enums, numbers, "x/y" as a vector
            {
                var m = g.GetType().GetMethod(a[1], All); var p = m.GetParameters();
                try { m.Invoke(g, p.Select((q, i) => Value(q.ParameterType, a[2 + i])).ToArray()); } catch (Exception e) { Logger.LogError(e); }
            }
            Logger.LogInfo("Befehl: " + line);
        }
    }

    static object Value(Type t, string s)
    {
        var c = System.Globalization.CultureInfo.InvariantCulture;
        if (t.IsEnum) return Enum.Parse(t, s);
        if (t.Name == "Vec") { var x = s.Split('/'); return Activator.CreateInstance(t, float.Parse(x[0], c), float.Parse(x[1], c)); }
        return Convert.ChangeType(s, t, c);
    }
}
