// How Lumen's installer looks: videos circling a play button that shines.
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Linq;

static class Look {
  public const string Name = "Lumen", Short = "Lumen", Exe = "Lumen.exe", Option = "", Ready = "Ready to watch",
    Tagline = "YouTube without ads and without an account. Your subscriptions stay on this PC.", UpdateText = "Lumen is already on this PC. Your subscriptions, playlists and history stay as they are.",
    RemoveText = "Your subscriptions, playlists and history stay on this PC. If you install Lumen again, they are back.", RemovedText = "Your subscriptions are still on this PC. Delete the folder %APPDATA%\\Lumen if you don't need them.",
    Foot = "Based on FreeTube, which is free software. Not made or supported by FreeTube, YouTube or Google.";
  static Color C(int r, int g, int b) { return Color.FromArgb(r, g, b); }
  public static readonly Color Accent = C(124, 140, 255), Ink = C(10, 12, 44), Dim = C(184, 184, 208), Back = C(13, 12, 20), Line = C(66, 62, 112), Star = C(226, 224, 255), Bar1 = C(255, 94, 138), Bar2 = C(140, 196, 255), Button1 = C(166, 196, 255), Button2 = C(122, 126, 255), Glow1 = Color.FromArgb(165, 52, 48, 140), Glow2 = Color.FromArgb(130, 20, 84, 104);
  static readonly Color[][] Skies = { new[] { C(255, 186, 120), C(214, 82, 126), C(62, 26, 72) }, new[] { C(126, 208, 255), C(214, 240, 255), C(48, 118, 96) }, new[] { C(28, 34, 92), C(98, 74, 176), C(14, 16, 44) }, new[] { C(255, 226, 150), C(255, 142, 104), C(110, 48, 40) }, new[] { C(130, 240, 214), C(38, 140, 160), C(12, 58, 84) }, new[] { C(255, 190, 226), C(170, 110, 230), C(64, 34, 112) }, new[] { C(186, 236, 150), C(84, 178, 120), C(20, 74, 62) } };
  static readonly float[] Seen = { .7f, .35f, .9f, .2f, .55f, .8f, .45f };

  static void Card(Graphics g, int i, float x, float y, float s, double near, float seen, double live) {
    var st = g.Save(); g.TranslateTransform(x, y); g.ScaleTransform(s, s); var r = new RectangleF(-50, -28, 100, 56); var c = Skies[i]; Func<double, Color, Color> a = (v, q) => Color.FromArgb((int)Math.Max(0, Math.Min(255, v * live * 255)), q);
    using (var p = SetupWindow.Round(new RectangleF(-51, -23, 102, 58), 12)) using (var b = new SolidBrush(a(.28, Color.Black))) g.FillPath(b, p); // shadow
    using (var p = SetupWindow.Round(r, 9)) {
      using (var b = new LinearGradientBrush(new RectangleF(-51, -29, 102, 58), a(1, c[0]), a(1, c[1]), 90f)) g.FillPath(b, p);
      using (var hill = new GraphicsPath()) { // a small landscape, different on every card
        if (i % 3 == 0) hill.AddLines(new[] { new PointF(-50, 14), new PointF(-26, -6), new PointF(-8, 10), new PointF(14, -14), new PointF(50, 16) }); else if (i % 3 == 1) { hill.AddCurve(new[] { new PointF(-50, 10), new PointF(-24, 2), new PointF(4, 12), new PointF(28, 3), new PointF(50, 10) }); } else hill.AddLines(new[] { new PointF(-50, 12), new PointF(-36, 12), new PointF(-36, -2), new PointF(-22, -2), new PointF(-22, 8), new PointF(-6, 8), new PointF(-6, -12), new PointF(10, -12), new PointF(10, 6), new PointF(26, 6), new PointF(26, 0), new PointF(40, 0), new PointF(40, 12), new PointF(50, 12) });
        hill.AddArc(32, 10, 18, 18, 0, 90); hill.AddArc(-50, 10, 18, 18, 90, 90); hill.CloseFigure();
        using (var b = new SolidBrush(a(.9, Color.White))) g.FillEllipse(b, i % 2 == 0 ? 20 : -34, -20, 13, 13); using (var b = new SolidBrush(a(1, c[2]))) g.FillPath(b, hill);
      }
      if (near < 1) using (var b = new SolidBrush(a((1 - near) * .62, Back))) g.FillPath(b, p); using (var n = new Pen(a(.18 + near * .22, Color.White), 1)) g.DrawPath(n, p);
    }
    using (var b = new SolidBrush(a(.4 * (.4 + near * .6), Color.White))) g.FillRectangle(b, -41, 20.5f, 82, 2.6f); using (var b = new SolidBrush(a(.4 + near * .6, C(255, 94, 138)))) g.FillRectangle(b, -41, 20.5f, 82 * seen, 2.6f); g.Restore(st);
  }
  /// 0, 0 is the middle of the picture. done: how much of the work is finished, 0 to 1.
  public static void Scene(Graphics g, double now, double angle, float done, bool work, bool end, bool remove) {
    float gone = remove ? done : 0, size = 48 + (float)Math.Sin(now * 1.5) * 1.2f + (remove ? -gone * 20 : done * 5), live = 1 - gone * .8f;
    using (var rays = new GraphicsPath(FillMode.Winding)) { // soft beams of light
      for (int i = 0; i < 9; i++) { double a = i * Math.PI * 2 / 9 + now * .09 + Math.Sin(i * 1.7) * .16, w = .085 + .05 * Math.Sin(i * 2.3 + now * .5); rays.AddPolygon(new[] { new PointF(0, 0), new PointF((float)Math.Cos(a - w) * 250, (float)Math.Sin(a - w) * 250), new PointF((float)Math.Cos(a + w) * 250, (float)Math.Sin(a + w) * 250) }); }
      using (var disc = new GraphicsPath()) { disc.AddEllipse(-235, -235, 470, 470); using (var b = new PathGradientBrush(disc) { CenterColor = Color.FromArgb((int)((62 + done * 30) * live), 178, 196, 255), SurroundColors = new[] { Color.FromArgb(0, 178, 196, 255) } }) g.FillPath(b, rays); }
    }
    SetupWindow.Glow(g, 0, 0, size * 3.4f, Color.FromArgb((int)(120 * live), 96, 112, 255)); SetupWindow.Glow(g, 0, 0, size * 1.9f, Color.FromArgb((int)(150 * live), 176, 206, 255));
    const int N = 7; double tilt = -.2; var ring = Enumerable.Range(0, N).Select(i => { double a = i * Math.PI * 2 / N + .5 + angle * .3, x = Math.Cos(a) * 138 * (1 + gone * .5), y = Math.Sin(a) * 84 * (1 + gone * .5); return new { i, z = Math.Sin(a), x = (float)(x * Math.Cos(tilt) - y * Math.Sin(tilt)), y = (float)(x * Math.Sin(tilt) + y * Math.Cos(tilt) + Math.Sin(now * .9 + i * 1.9) * 3) }; }).OrderBy(c => c.z).ToArray();
    Action<bool> half = front => { foreach (var c in ring) if (c.z > 0 == front) { double near = (c.z + 1) / 2; Card(g, c.i, c.x, c.y, (float)(.6 + near * .38), near, work && !remove ? done : end && !remove ? 1 : Seen[c.i], 1 - gone); } };
    half(false); var r = new RectangleF(-size, -size, size * 2, size * 2);
    using (var p = SetupWindow.Round(r, size * .54f)) {
      using (var b = new LinearGradientBrush(new RectangleF(r.X - 1, r.Y - 1, r.Width + 2, r.Height + 2), Color.White, Color.Black, 48f) { InterpolationColors = new ColorBlend { Colors = new[] { C(140, 214, 255), C(88, 150, 244), C(100, 88, 232) }, Positions = new[] { 0f, .48f, 1f } } }) g.FillPath(b, p);
      var clip = g.Save(); g.SetClip(p, CombineMode.Intersect); SetupWindow.Glow(g, -size * .42f, -size * .5f, size * 1.05f, Color.FromArgb(150, 255, 255, 255)); g.Restore(clip); using (var n = new Pen(Color.FromArgb(110, 226, 236, 255), 1.3f)) g.DrawPath(n, p);
    }
    float t = size * .36f; var tri = new[] { new PointF(-t * .72f, -t), new PointF(t * 1.08f, 0), new PointF(-t * .72f, t) }; g.FillPolygon(Brushes.White, tri); using (var n = new Pen(Color.White, size * .14f) { LineJoin = LineJoin.Round }) g.DrawPolygon(n, tri); half(true);
  }
}
