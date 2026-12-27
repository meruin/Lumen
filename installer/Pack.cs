// All files of Lumen in one small packet. Uses the strong compression that is part of Windows 8 and newer (LZMS).
// Layout: number of files, then name and size of each; number of blocks, then size, packed size, SHA-256 and content of each.
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Threading.Tasks;

static class Pack {
  const int Block = 64 << 20;
  public class Reader : IDisposable {
    public readonly List<KeyValuePair<string, long>> Files = new List<KeyValuePair<string, long>>(); public readonly long Total; readonly BinaryReader r; readonly IntPtr h; int left, at; byte[] now = new byte[0];
    public Reader(Stream s) { r = new BinaryReader(s); for (int n = r.ReadInt32(); n > 0; n--) { var name = r.ReadString(); var size = r.ReadInt64(); Files.Add(new KeyValuePair<string, long>(name, size)); Total += size; } left = r.ReadInt32(); if (!CreateDecompressor(5, IntPtr.Zero, out h)) throw new Win32Exception(); }
    public void Copy(long n, Stream to, Action<int> moved) {
      while (n > 0) {
        if (at == now.Length) { if (left-- == 0) throw new InvalidDataException("This installer is damaged. Download it again."); int size = r.ReadInt32(), small = r.ReadInt32(); var sum = r.ReadBytes(32); var data = r.ReadBytes(small); using (var sha = new SHA256Cng()) if (!sha.ComputeHash(data).SequenceEqual(sum)) throw new InvalidDataException("This installer is damaged. Download it again."); if (now.Length != size) now = new byte[size]; at = 0; IntPtr got; if (!Decompress(h, data, (IntPtr)small, now, (IntPtr)size, out got)) throw new Win32Exception(); if ((long)got != size) throw new InvalidDataException("This installer is damaged. Download it again."); }
        int k = (int)Math.Min(Math.Min(n, now.Length - at), 1 << 20); to.Write(now, at, k); at += k; n -= k; moved(k);
      }
    }
    public void Dispose() { CloseDecompressor(h); r.Dispose(); }
  }
  /// Used by build.ps1 only
  public static void Write(string dir, string to) {
    dir = Path.GetFullPath(dir).TrimEnd('\\') + "\\"; var files = Directory.GetFiles(dir, "*", SearchOption.AllDirectories).OrderBy(f => Path.GetExtension(f)).ThenBy(f => f, StringComparer.OrdinalIgnoreCase).ToArray(); var blocks = new List<byte[]>(); var cur = new MemoryStream();
    foreach (var f in files) using (var s = File.OpenRead(f)) { var b = new byte[1 << 20]; int n; while ((n = s.Read(b, 0, (int)Math.Min(b.Length, Block - cur.Length))) > 0) { cur.Write(b, 0, n); if (cur.Length == Block) { blocks.Add(cur.ToArray()); cur = new MemoryStream(); } } } if (cur.Length > 0) blocks.Add(cur.ToArray());
    var small = new byte[blocks.Count][]; Parallel.For(0, blocks.Count, new ParallelOptions { MaxDegreeOfParallelism = Math.Max(1, Math.Min(4, Environment.ProcessorCount / 2)) }, i => { IntPtr h, got; uint size = Block; if (!CreateCompressor(5, IntPtr.Zero, out h) || !SetCompressorInformation(h, 1, ref size, 4)) throw new Win32Exception(); var o = new byte[blocks[i].Length + (1 << 20)]; if (!Compress(h, blocks[i], (IntPtr)blocks[i].Length, o, (IntPtr)o.Length, out got)) throw new Win32Exception(); CloseCompressor(h); Array.Resize(ref o, (int)got); small[i] = o; });
    using (var w = new BinaryWriter(File.Create(to))) using (var sha = new SHA256Cng()) { w.Write(files.Length); foreach (var f in files) { w.Write(f.Substring(dir.Length)); w.Write(new FileInfo(f).Length); } w.Write(small.Length); for (int i = 0; i < small.Length; i++) { w.Write(blocks[i].Length); w.Write(small[i].Length); w.Write(sha.ComputeHash(small[i])); w.Write(small[i]); } }
  }
  [DllImport("cabinet.dll", SetLastError = true)] static extern bool CreateCompressor(uint kind, IntPtr none, out IntPtr h);
  [DllImport("cabinet.dll", SetLastError = true)] static extern bool SetCompressorInformation(IntPtr h, int what, ref uint v, IntPtr n);
  static bool SetCompressorInformation(IntPtr h, int what, ref uint v, int n) { return SetCompressorInformation(h, what, ref v, (IntPtr)n); }
  [DllImport("cabinet.dll", SetLastError = true)] static extern bool Compress(IntPtr h, byte[] a, IntPtr n, byte[] b, IntPtr m, out IntPtr got);
  [DllImport("cabinet.dll")] static extern bool CloseCompressor(IntPtr h);
  [DllImport("cabinet.dll", SetLastError = true)] static extern bool CreateDecompressor(uint kind, IntPtr none, out IntPtr h);
  [DllImport("cabinet.dll", SetLastError = true)] static extern bool Decompress(IntPtr h, byte[] a, IntPtr n, byte[] b, IntPtr m, out IntPtr got);
  [DllImport("cabinet.dll")] static extern bool CloseDecompressor(IntPtr h);
}
static class Packer { static void Main(string[] a) { Pack.Write(a[0], a[1]); } }
