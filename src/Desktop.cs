using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using static RhythmNow.Native;

namespace RhythmNow
{
    /// <summary>바탕화면 파일의 아이콘 '사본' 을 꺼내 춤추게 한다. 파일은 목록과 아이콘만 읽고 옮기거나 바꾸지 않는다.</summary>
    sealed class IconDance : IDisposable
    {
        sealed class Sprite : QuietForm
        {
            public double X, Y, HomeX, HomeY, V, Up; public int Col;
            public Sprite(Bitmap b, int x, int y)
            {
                Ex |= 0x80000 | 0x20; FormBorderStyle = FormBorderStyle.None; X = HomeX = x; Y = HomeY = y;
                IntPtr screen = GetDC(IntPtr.Zero), dc = CreateCompatibleDC(screen), h = b.GetHbitmap(Color.FromArgb(0)), old = SelectObject(dc, h);
                var p = new POINT { X = x, Y = y }; var s = new SIZE { W = b.Width, H = b.Height }; var z = new POINT(); var f = new BLEND { Alpha = 255, Format = 1 };
                UpdateLayeredWindow(Handle, screen, ref p, ref s, dc, ref z, 0, ref f, 2);
                SelectObject(dc, old); DeleteObject(h); DeleteDC(dc); ReleaseDC(IntPtr.Zero, screen); Reveal();
            }
        }
        readonly List<Sprite> all = new List<Sprite>(); readonly Rectangle area; bool leaving; double mix, spin;
        public bool Gone => leaving && all.All(s => s.Y > area.Bottom + 80);

        public IconDance(Rectangle area, float scale)
        {
            this.area = area; int cell = (int)(100 * scale), size = (int)(56 * scale), i = 0, rows = Math.Max(1, area.Height / cell);
            foreach (var f in Files())
            {
                using (var b = Load(f, size)) if (b != null) { all.Add(new Sprite(b, area.X + (cell - size) / 2 + i / rows * cell, area.Y + (cell - size) / 2 + i % rows * cell) { Col = i }); i++; }
                if (i >= 32) break;
            }
        }
        static IEnumerable<string> Files()
        {
            foreach (var d in new[] { Environment.SpecialFolder.DesktopDirectory, Environment.SpecialFolder.CommonDesktopDirectory })
            {
                string[] e; try { e = Directory.GetFileSystemEntries(Environment.GetFolderPath(d)); } catch (Exception x) when (x is IOException || x is UnauthorizedAccessException || x is ArgumentException) { continue; }
                foreach (var f in e) { FileAttributes a; try { a = File.GetAttributes(f); } catch (IOException) { continue; } catch (UnauthorizedAccessException) { continue; } if ((a & (FileAttributes.Hidden | FileAttributes.System)) == 0) yield return f; }
            }
        }
        static Bitmap Load(string path, int size)
        {
            var i = new SHFILEINFO(); if (SHGetFileInfo(path, 0, ref i, Marshal.SizeOf(i), 0x100) == IntPtr.Zero || i.hIcon == IntPtr.Zero) return null;
            try { using (var ic = Icon.FromHandle(i.hIcon)) using (var src = ic.ToBitmap()) { var b = new Bitmap(size, size, PixelFormat.Format32bppPArgb); using (var g = Graphics.FromImage(b)) { g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.DrawImage(src, 0, 0, size, size); } return b; } }
            finally { DestroyIcon(i.hIcon); }
        }
        public void Hit(int lane) { spin += .12; for (int i = lane; i < all.Count; i += 4) all[i].V = -26; }
        public void Leave() => leaving = true;
        /// <summary>처음 16박은 제자리에서 뛰고, 그 뒤에는 게임 창 둘레를 돈다.</summary>
        public void Step(double beat, Rectangle win)
        {
            mix += ((beat > 16 && !leaving ? 1 : 0) - mix) * .06; spin += .006; int n = all.Count; double cx = win.X + win.Width / 2.0, cy = win.Y + win.Height / 2.0;
            for (int i = 0; i < n; i++)
            {
                var s = all[i];
                if (leaving) { s.V += 2.2; s.Y += s.V; }
                else
                {
                    s.V += 3; s.Up = Math.Min(0, s.Up + s.V); if (s.Up == 0) s.V = 0;
                    double hop = -Math.Abs(Math.Sin((beat + (i % 2) * .5) * Math.PI)) * 22, a = spin + i * Math.PI * 2 / n;
                    double rx = Math.Min(win.Width * .5 + 70, area.Width / 2.0 - 40), ry = Math.Min(win.Height * .5 + 60, area.Height / 2.0 - 40);
                    s.X = s.HomeX + (cx + Edge(Math.Cos(a)) * rx - s.Width / 2.0 - s.HomeX) * mix; s.Y = s.HomeY + (cy + Edge(Math.Sin(a)) * ry - s.Height / 2.0 - s.HomeY) * mix + hop + s.Up;
                }
                s.Move((int)s.X, (int)s.Y);
            }
        }
        static double Edge(double v) => Math.Sign(v) * Math.Pow(Math.Abs(v), .45);   // 원보다 네모에 가깝게 돌아 게임을 가리지 않는다
        public void Dispose() { foreach (var s in all) s.Dispose(); all.Clear(); }
    }

    /// <summary>바탕화면 배경 층(아이콘 뒤)에 까는 그림. 배경 설정은 바꾸지 않으므로 창이 사라지면 원래 배경이 그대로 보인다.</summary>
    sealed class Wall : IDisposable
    {
        sealed class Ring { public int Lane; public double R; }
        readonly Thread t; volatile bool stop; readonly Queue<int> hits = new Queue<int>(); readonly double spb, beat0; readonly Stopwatch w = Stopwatch.StartNew();
        public static string Status = "";
        public Wall(double spb, double beat0) { this.spb = spb; this.beat0 = beat0; t = new Thread(Run) { IsBackground = true, Name = "wall" }; t.SetApartmentState(ApartmentState.STA); t.Start(); }
        public void Hit(int lane) { lock (hits) hits.Enqueue(lane); }

        void Run()
        {
            IntPtr prog = FindWindow("Progman", null); if (prog == IntPtr.Zero) { Status = "no progman"; return; }
            SendMessageTimeout(prog, 0x052C, new IntPtr(0xD), new IntPtr(1), 2, 500, out _);   // 배경 층을 따로 만들게 하는 신호
            IntPtr view = FindWindowEx(prog, IntPtr.Zero, "SHELLDLL_DefView", null), layer = FindWindowEx(prog, IntPtr.Zero, "WorkerW", null), parent = prog;
            if (view == IntPtr.Zero)   // 예전 구조: DefView 를 가진 WorkerW 바로 뒤의 WorkerW
                EnumWindows((h, l) => { if (FindWindowEx(h, IntPtr.Zero, "SHELLDLL_DefView", null) != IntPtr.Zero) parent = FindWindowEx(IntPtr.Zero, h, "WorkerW", null); return true; }, IntPtr.Zero);
            if (parent == IntPtr.Zero) { Status = "no layer"; return; }
            GetWindowRect(parent, out var pr); var scr = Screen.PrimaryScreen.Bounds;
            using (var f = new Form { FormBorderStyle = FormBorderStyle.None, ShowInTaskbar = false, StartPosition = FormStartPosition.Manual, Bounds = new Rectangle(-32000, 0, scr.Width, scr.Height) })
            {
                var h = f.Handle; SetWindowLong(h, -16, (GetWindowLong(h, -16) & ~unchecked((int)0x80000000)) | 0x40000000); SetWindowLong(h, -20, GetWindowLong(h, -20) | 0x80000 | 0x08000000 | 0x20);
                if (SetParent(h, parent) == IntPtr.Zero) { Status = "SetParent failed " + Marshal.GetLastWin32Error(); return; }
                SetLayeredWindowAttributes(h, 0, 0, 2);   // 반드시 붙인 뒤에: 먼저 부르면 창은 있어도 화면에 합성되지 않는다 (Windows 11)
                SetWindowPos(h, view != IntPtr.Zero ? view : IntPtr.Zero, scr.X - pr.L, scr.Y - pr.T, scr.Width, scr.Height, NOACTIVATE | SHOW);
                if (layer != IntPtr.Zero) SetWindowPos(layer, h, 0, 0, 0, 0, NOMOVE | NOSIZE | NOACTIVATE | ASYNC);
                Status = "ok"; var rings = new List<Ring>(); double alpha = 0;
                using (var buf = new Bitmap(scr.Width / 2, scr.Height / 2, PixelFormat.Format32bppRgb)) using (var g = Graphics.FromImage(buf)) using (var o = Graphics.FromHwnd(h))
                {
                    g.SmoothingMode = SmoothingMode.AntiAlias; o.InterpolationMode = InterpolationMode.Low; o.CompositingMode = CompositingMode.SourceCopy; float cx = buf.Width / 2f, cy = buf.Height / 2f;
                    while (!stop || alpha > .02)
                    {
                        long a = w.ElapsedMilliseconds; alpha += ((stop ? 0 : 1) - alpha) * .25; SetLayeredWindowAttributes(h, 0, (byte)(alpha * 255), 2);
                        lock (hits) while (hits.Count > 0) rings.Add(new Ring { Lane = hits.Dequeue(), R = 30 });
                        double b = beat0 + a / spb, pulse = Math.Pow(1 - (b - Math.Floor(b)), 3); g.Clear(Stunts.Ink);
                        foreach (var r in rings) { r.R += 6 + r.R * .035; using (var p = new Pen(Stunts.Lane[r.Lane], (float)(4 + r.R * .05))) g.DrawEllipse(p, (float)(cx - r.R), (float)(cy - r.R), (float)r.R * 2, (float)r.R * 2); }
                        rings.RemoveAll(r => r.R > buf.Width);
                        using (var p = new Pen(Color.White, 2 + (float)pulse * 4)) g.DrawEllipse(p, cx - 60, cy - 60, 120, 120);
                        o.DrawImage(buf, 0, 0, scr.Width, scr.Height); Application.DoEvents(); Thread.Sleep((int)Math.Max(1, 33 - (w.ElapsedMilliseconds - a)));
                    }
                }
                SetWindowPos(h, IntPtr.Zero, 0, 0, 0, 0, NOMOVE | NOSIZE | NOZORDER | NOACTIVATE | HIDE); SetParent(h, IntPtr.Zero);
            }
            RedrawWindow(prog, IntPtr.Zero, IntPtr.Zero, 0x1 | 0x80 | 0x4);
        }
        public void Dispose() { stop = true; }
    }

    /// <summary>
    /// 메모장. 사용자가 열어 둔 메모장과 섞이지 않도록 Windows 에 든 기본 메모장을 임시 폴더에 복사해 따로 띄운다.
    /// 글은 편집 칸에 직접 넣으므로 키보드 포커스가 필요 없다.
    /// </summary>
    sealed class Memo : IDisposable
    {
        Process p; IntPtr win, edit, job; bool shown; readonly ManualResetEventSlim ready = new ManualResetEventSlim();
        public static Memo Prepare()
        {
            var m = new Memo(); LockSetForegroundWindow(1);   // 새 프로그램이 포커스를 가져가지 못하게
            ThreadPool.QueueUserWorkItem(_ => { try { m.Launch(); } catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is System.ComponentModel.Win32Exception || e is InvalidOperationException) { Debug.WriteLine(e); } finally { m.ready.Set(); } });
            return m;
        }
        void Launch()
        {
            string sys = Environment.GetFolderPath(Environment.SpecialFolder.System), dir = Path.Combine(Path.GetTempPath(), "RhythmNow", "memo"), exe = Path.Combine(dir, "notepad.exe");
            Directory.CreateDirectory(dir); CopyNew(Path.Combine(sys, "notepad.exe"), exe);
            foreach (var d in Directory.GetDirectories(sys, "*-*")) { var mui = Path.Combine(d, "notepad.exe.mui"); if (!File.Exists(mui)) continue; var to = Path.Combine(dir, Path.GetFileName(d)); Directory.CreateDirectory(to); CopyNew(mui, Path.Combine(to, "notepad.exe.mui")); }
            p = Process.Start(new ProcessStartInfo(exe) { UseShellExecute = true, WindowStyle = ProcessWindowStyle.Hidden });
            job = CreateJobObject(IntPtr.Zero, null); var l = new JOBLIMIT { Flags = 0x2000 }; SetInformationJobObject(job, 9, ref l, Marshal.SizeOf(l)); AssignProcessToJobObject(job, p.Handle);
            for (int i = 0; i < 60 && edit == IntPtr.Zero && !p.HasExited; i++)
            {
                Thread.Sleep(50);
                EnumWindows((h, _) => { GetWindowThreadProcessId(h, out var id); if (id == p.Id && ClassOf(h) == "Notepad") { win = h; EnumChildWindows(h, (c, __) => { var n = ClassOf(c); if (n == "Edit" || n.StartsWith("RichEdit", StringComparison.Ordinal)) edit = c; return edit == IntPtr.Zero; }, IntPtr.Zero); return false; } return true; }, IntPtr.Zero);
            }
        }
        static void CopyNew(string a, string b) { if (!File.Exists(b) || File.GetLastWriteTimeUtc(a) != File.GetLastWriteTimeUtc(b)) File.Copy(a, b, true); }
        public void Show(Rectangle game, Rectangle area)
        {
            if (!ready.IsSet || edit == IntPtr.Zero) return;
            int w = area.Width * 26 / 100, h = area.Height * 46 / 100, x = Math.Min(game.Right - 60, area.Right - w - 10);
            SetWindowPos(win, TOPMOST, x, game.Y + (game.Height - h) / 2, w, h, NOACTIVATE | SHOW | ASYNC); shown = true;
        }
        public void Type(string s)
        {
            if (!shown || s.Length == 0) return; s = s.Replace("\n", "\r\n");
            SendMessageTimeout(edit, 0xB1, new IntPtr(int.MaxValue), new IntPtr(int.MaxValue), 2, 60, out _); SendMessageTimeout(edit, 0xC2, IntPtr.Zero, s, 2, 60, out _);
        }
        public string Text { get { if (edit == IntPtr.Zero) return null; SendMessageTimeout(edit, 0xE, IntPtr.Zero, IntPtr.Zero, 2, 200, out var n); return n.ToString(); } }
        public void Hide() { if (!shown) return; shown = false; SetWindowPos(win, IntPtr.Zero, 0, 0, 0, 0, NOMOVE | NOSIZE | NOZORDER | NOACTIVATE | HIDE | ASYNC); }
        public void Dispose()
        {
            LockSetForegroundWindow(2); ready.Wait(3500);
            try { if (p != null && !p.HasExited) p.Kill(); } catch (Exception e) when (e is InvalidOperationException || e is System.ComponentModel.Win32Exception) { }   // 이 게임이 띄운 사본만
            p?.Dispose(); p = null; edit = IntPtr.Zero;
        }
    }
}
