// Lumen's installer and uninstaller. Installs for the current Windows user only, no administrator rights needed.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

static class Setup {
  const string Uninst = "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Lumen", AppId = "app.lumen.desktop"; // the id Windows knows Lumen's notifications by
  const string OldId = "90764471-e322-5993-b200-de6e4d3c38c2", OldUninst = "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\" + OldId; // the installer Lumen had up to December 2026
  static string Folder(Environment.SpecialFolder f, params string[] p) { return Path.Combine(new[] { Environment.GetFolderPath(f) }.Concat(p).ToArray()); }
  static readonly string StartLink = Folder(Environment.SpecialFolder.Programs, "Lumen.lnk"), DeskLink = Folder(Environment.SpecialFolder.DesktopDirectory, "Lumen.lnk");
  public static Action<double> Step = p => { }; public static string Target = Folder(Environment.SpecialFolder.LocalApplicationData, "Programs", "Lumen"); public static bool FilesOnly;
  static Stream Payload { get { return Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.bin"); } }

  [STAThread] static int Main(string[] a) {
    Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
    int x = Array.IndexOf(a, "--extract"); if (x >= 0) { Unpack(Path.GetFullPath(a[x + 1])); return 0; } // files only, no window, nothing is registered
    foreach (var key in new[] { Uninst, "Software\\" + OldId }) using (var k = Registry.CurrentUser.OpenSubKey(key)) { var d = k == null ? null : k.GetValue("InstallLocation") as string; if (!string.IsNullOrEmpty(d) && File.Exists(Path.Combine(d, "Lumen.exe"))) { Target = d.TrimEnd('\\'); break; } } // an update goes where Lumen already is
    int t = Array.IndexOf(a, "--try"); if (t >= 0) { Target = Path.GetFullPath(a[t + 1]); FilesOnly = true; } // the window, but files only
    int u = Array.IndexOf(a, "--remove"); if (u >= 0) { Target = Path.GetFullPath(a[u + 1]); Application.Run(new SetupWindow(true)); return 0; }
    if (a.Contains("--uninstall") || Payload == null) {
      var c = Path.Combine(Path.GetTempPath(), "Lumen-uninstall-" + Guid.NewGuid().ToString("N") + ".exe"); File.Copy(Application.ExecutablePath, c); // a running program cannot delete itself
      Process.Start(new ProcessStartInfo(c, "--remove \"" + Path.GetDirectoryName(Application.ExecutablePath) + "\"") { UseShellExecute = false, WorkingDirectory = Path.GetTempPath() }); return 0;
    }
    Application.Run(new SetupWindow(false)); return 0;
  }
  public static bool Present { get { return File.Exists(Path.Combine(Target, "Lumen.exe")); } } public static bool HasDesktop { get { return File.Exists(DeskLink); } } public static bool HasOpen { get { return true; } }

  static void Unpack(string dir) {
    dir = dir.TrimEnd('\\'); Directory.CreateDirectory(dir); var names = new List<string>();
    using (var s = Payload) using (var p = new Pack.Reader(s)) { double done = 0; foreach (var f in p.Files) {
      var to = Path.GetFullPath(Path.Combine(dir, f.Key)); if (!to.StartsWith(dir + "\\")) throw new InvalidDataException(f.Key); Directory.CreateDirectory(Path.GetDirectoryName(to));
      using (var o = File.Create(to)) p.Copy(f.Value, o, n => { done += n; Step(done / p.Total); }); names.Add(f.Key);
    } }
    var list = Path.Combine(dir, "files.txt"); if (File.Exists(list)) foreach (var old in File.ReadAllLines(list).Except(names)) Delete(dir, old); File.WriteAllLines(list, names);
  }
  static void Delete(string dir, string rel) { var p = Path.GetFullPath(Path.Combine(dir, rel)); if (p.StartsWith(dir.TrimEnd('\\') + "\\") && File.Exists(p)) for (int i = 0; ; i++) try { File.Delete(p); return; } catch (Exception e) { if (i > 20 || !(e is IOException || e is UnauthorizedAccessException)) throw; Thread.Sleep(250); } }
  static Process[] Open(string exe) { return Process.GetProcessesByName("Lumen").Where(p => { try { return string.Equals(p.MainModule.FileName, exe, StringComparison.OrdinalIgnoreCase); } catch { return false; } }).ToArray(); }
  static void Close(string dir) {
    var exe = Path.Combine(dir, "Lumen.exe"); for (int i = 0; i < 40; i++) { var open = Open(exe); if (open.Length == 0) return; if (i % 5 == 0) foreach (var p in open) try { p.CloseMainWindow(); } catch (InvalidOperationException) { } Thread.Sleep(250); } // the same as clicking the X, so nothing is lost
    throw new IOException("Lumen is still open. Close it, also next to the clock, and try again.");
  }
  public static void Install(bool desktop, bool open) {
    if (!FilesOnly) using (var k = Registry.LocalMachine.OpenSubKey(OldUninst)) if (k != null) throw new IOException("Lumen is installed for all users of this PC. Remove it in Windows Settings under Apps first. Your subscriptions are kept.");
    Close(Target); Unpack(Target); if (FilesOnly) return; var exe = Path.Combine(Target, "Lumen.exe"); var cu = Registry.CurrentUser;
    Link(StartLink, exe); if (desktop) Link(DeskLink, exe); else if (File.Exists(DeskLink)) File.Delete(DeskLink);
    using (var k = cu.CreateSubKey(Uninst)) { k.SetValue("DisplayName", "Lumen"); k.SetValue("DisplayVersion", Build.Version); k.SetValue("DisplayIcon", exe); k.SetValue("Publisher", "Lumen"); k.SetValue("InstallLocation", Target); k.SetValue("UninstallString", "\"" + Path.Combine(Target, "Uninstall.exe") + "\" --uninstall"); k.SetValue("NoModify", 1); k.SetValue("NoRepair", 1); k.SetValue("EstimatedSize", (int)(File.ReadAllLines(Path.Combine(Target, "files.txt")).Sum(f => new FileInfo(Path.Combine(Target, f)).Length) / 1024)); }
    Set("Software\\Classes\\lumen", "", "URL:lumen"); Set("Software\\Classes\\lumen", "URL Protocol", ""); Set("Software\\Classes\\lumen\\shell\\open\\command", "", "\"" + exe + "\" \"%1\"");
    // what the old installer left: its uninstaller, its entry in Windows Settings and a copy of itself
    Delete(Target, "Uninstall Lumen.exe"); cu.DeleteSubKeyTree(OldUninst, false); cu.DeleteSubKeyTree("Software\\" + OldId, false); var copy = Folder(Environment.SpecialFolder.LocalApplicationData, "lumen-updater"); try { if (Directory.Exists(copy)) { Delete(copy, "installer.exe"); Prune(copy); } } catch (IOException) { } catch (UnauthorizedAccessException) { }
    SHChangeNotify(0x08000000, 0, IntPtr.Zero, IntPtr.Zero);
  }
  static void Prune(string dir) { foreach (var d in Directory.GetDirectories(dir, "*", SearchOption.AllDirectories).OrderByDescending(d => d.Length).Concat(new[] { dir })) if (!Directory.EnumerateFileSystemEntries(d).Any()) try { Directory.Delete(d); } catch (IOException) { } }
  public static void Remove(string dir) {
    var list = Path.Combine(dir, "files.txt"); if (!File.Exists(list) || !File.Exists(Path.Combine(dir, "Uninstall.exe"))) throw new IOException("Lumen was not found in this folder.");
    Close(dir); var all = File.ReadAllLines(list); for (int i = 0; i < all.Length; i++) { Delete(dir, all[i]); Step((i + 1.0) / all.Length); } Delete(dir, "files.txt"); Prune(dir); // only what the installer put there
    if (FilesOnly) return; foreach (var l in new[] { StartLink, DeskLink }) if (File.Exists(l)) File.Delete(l);
    var cu = Registry.CurrentUser; cu.DeleteSubKeyTree(Uninst, false); bool mine; using (var k = cu.OpenSubKey("Software\\Classes\\lumen\\shell\\open\\command")) mine = k != null && (k.GetValue("") as string ?? "").IndexOf(Path.Combine(dir, "Lumen.exe"), StringComparison.OrdinalIgnoreCase) >= 0; if (mine) cu.DeleteSubKeyTree("Software\\Classes\\lumen", false);
    SHChangeNotify(0x08000000, 0, IntPtr.Zero, IntPtr.Zero);
  }
  static void Set(string key, string name, string value) { using (var k = Registry.CurrentUser.CreateSubKey(key)) k.SetValue(name, value); }
  internal static void Link(string path, string exe) {
    dynamic sh = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell")); dynamic l = sh.CreateShortcut(path); l.TargetPath = exe; l.WorkingDirectory = Path.GetDirectoryName(exe); l.IconLocation = exe + ",0"; l.Description = "Lumen"; l.Save();
    var iid = typeof(IStore).GUID; IStore s; Marshal.ThrowExceptionForHR(SHGetPropertyStoreFromParsingName(path, IntPtr.Zero, 2, ref iid, out s)); var key = new Key { Set = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), Id = 5 }; var v = new Value { Kind = 31, Text = Marshal.StringToCoTaskMemUni(AppId) };
    try { Marshal.ThrowExceptionForHR(s.SetValue(ref key, ref v)); Marshal.ThrowExceptionForHR(s.Commit()); } finally { Marshal.FreeCoTaskMem(v.Text); Marshal.ReleaseComObject(s); }
  }
  [StructLayout(LayoutKind.Sequential, Pack = 4)] struct Key { public Guid Set; public int Id; }
  [StructLayout(LayoutKind.Sequential)] struct Value { public ushort Kind, A, B, C; public IntPtr Text, More; }
  [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IStore { [PreserveSig] int GetCount(out uint n); [PreserveSig] int GetAt(uint i, out Key k); [PreserveSig] int GetValue(ref Key k, out Value v); [PreserveSig] int SetValue(ref Key k, ref Value v); [PreserveSig] int Commit(); }
  [DllImport("shell32.dll", CharSet = CharSet.Unicode)] static extern int SHGetPropertyStoreFromParsingName(string path, IntPtr bind, int flags, ref Guid iid, out IStore store);
  [DllImport("shell32.dll")] static extern void SHChangeNotify(int e, uint f, IntPtr a, IntPtr b);
}
