// Sendet Tastatur (Scancodes) und relative Mausbewegung, NUR solange Pummel Party im Vordergrund ist.
// Aufruf: gameinput focus "down:w wait:0.5 tap:space up:w move:120,0 mdown:l wait:3 mup:l"
using System.Diagnostics; using System.Globalization; using System.Runtime.InteropServices;
static class P {
  [StructLayout(LayoutKind.Sequential)] struct MI { public int dx, dy; public uint data, flags, time; public IntPtr extra; }
  [StructLayout(LayoutKind.Sequential)] struct KI { public ushort vk, scan; public uint flags, time; public IntPtr extra; }
  [StructLayout(LayoutKind.Explicit)] struct U { [FieldOffset(0)] public MI mi; [FieldOffset(0)] public KI ki; }
  [StructLayout(LayoutKind.Sequential)] struct INPUT { public uint type; public U u; }
  [DllImport("user32.dll", SetLastError = true)] static extern uint SendInput(uint n, INPUT[] i, int size);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  static readonly Dictionary<string, ushort> Scan = new() { ["w"]=0x11,["a"]=0x1E,["s"]=0x1F,["d"]=0x20,["e"]=0x12,["f"]=0x21,["q"]=0x10,["r"]=0x13,["space"]=0x39,["enter"]=0x1C,["esc"]=0x01,["shift"]=0x2A,["ctrl"]=0x1D,["1"]=2,["2"]=3,["up"]=0xE048,["down"]=0xE050,["left"]=0xE04B,["right"]=0xE04D };
  static readonly HashSet<string> Held = new(); static readonly HashSet<string> HeldM = new();
  static bool Front() { GetWindowThreadProcessId(GetForegroundWindow(), out var pid); try { return Process.GetProcessById((int)pid).ProcessName.Equals("PummelParty", StringComparison.OrdinalIgnoreCase); } catch { return false; } }
  static void Send(INPUT i) { SendInput(1, new[] { i }, Marshal.SizeOf<INPUT>()); }
  static void Key(string k, bool up) { var sc = Scan[k]; uint f = 8u | (up ? 2u : 0u) | ((sc & 0xFF00) != 0 ? 1u : 0u); Send(new INPUT { type = 1, u = new U { ki = new KI { scan = (ushort)(sc & 0xFF), flags = f } } }); if (up) Held.Remove(k); else Held.Add(k); }
  static void Btn(string b, bool up) { uint f = b == "r" ? (up ? 0x10u : 0x8u) : (up ? 0x4u : 0x2u); Send(new INPUT { u = new U { mi = new MI { flags = f } } }); if (up) HeldM.Remove(b); else HeldM.Add(b); }
  static void ReleaseAll() { foreach (var k in Held.ToArray()) Key(k, true); foreach (var b in HeldM.ToArray()) Btn(b, true); }
  static bool Wait(double s) { var sw = Stopwatch.StartNew(); while (sw.Elapsed.TotalSeconds < s) { if (!Front()) return false; Thread.Sleep(5); } return true; }
  static int Main(string[] a) {
    CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
    if (a[0] == "focus") { var p = Process.GetProcessesByName("PummelParty").FirstOrDefault(); if (p == null) return 3; SetForegroundWindow(p.MainWindowHandle); Thread.Sleep(150); a = a[1..]; }
    if (!Front()) { Console.WriteLine("ABBRUCH: Pummel Party ist nicht im Vordergrund"); return 2; }
    // Dauerbetrieb: jede Eingabezeile ist eine Folge, Antwort je Zeile. Spart den Prozessstart (rund 0,5 s)
    if (a.Length > 0 && a[0] == "stdin") { Console.WriteLine("ok"); try { for (string? l; (l = Console.ReadLine()) != null;) Run(l); } finally { ReleaseAll(); } return 0; }
    try { return Run(string.Join(' ', a)); } finally { ReleaseAll(); }
  }
  static int Run(string line) {
      foreach (var t in line.Split(' ', StringSplitOptions.RemoveEmptyEntries)) {
        if (!Front()) { Console.WriteLine("ABBRUCH: Fokus verloren bei " + t); return 2; }
        var p = t.Split(':', 2); var v = p.Length > 1 ? p[1] : "";
        switch (p[0]) {
          case "down": Key(v, false); break; case "up": Key(v, true); break;
          case "tap": Key(v, false); Wait(0.08); Key(v, true); Wait(0.03); break;
          case "mdown": Btn(v, false); break; case "mup": Btn(v, true); break;
          case "click": Btn(v, false); Wait(0.08); Btn(v, true); Wait(0.03); break;
          case "wait": if (!Wait(double.Parse(v))) { Console.WriteLine("ABBRUCH: Fokus verloren"); return 2; } break;
          case "move": { var q = v.Split(','); int x = int.Parse(q[0]), y = int.Parse(q[1]); int n = Math.Max(1, Math.Max(Math.Abs(x), Math.Abs(y)) / 10); int dx = 0, dy = 0; for (int i = 1; i <= n; i++) { int tx = x * i / n, ty = y * i / n; Send(new INPUT { u = new U { mi = new MI { dx = tx - dx, dy = ty - dy, flags = 1 } } }); dx = tx; dy = ty; Thread.Sleep(8); } break; }
          default: Console.WriteLine("unbekannt: " + t); return 1;
        }
      }
    Console.WriteLine("ok"); return 0;
  }
}
