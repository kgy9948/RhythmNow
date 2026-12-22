using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Linq;
using System.Threading;
using System.Windows.Forms;
using static RhythmNow.Native;

namespace RhythmNow
{
    /// <summary>창 기믹의 지휘자. 모든 창은 포커스를 받지 않으며, Stop 한 번으로 전부 제자리로 돌아간다.</summary>
    sealed class Stunts : IDisposable
    {
        public static readonly Color[] Lane = { Color.FromArgb(255, 107, 129), Color.FromArgb(255, 184, 51), Color.FromArgb(47, 208, 176), Color.FromArgb(109, 155, 255) };
        public static readonly Color Ink = Color.FromArgb(15, 16, 19);
        static readonly string[] Keys = { "D", "F", "J", "K" };

        readonly Form main;
        readonly Dictionary<string, Clock> on = new Dictionary<string, Clock>();
        readonly List<Toast> toasts = new List<Toast>();
        Rectangle home, saved; FormWindowState savedState; FormBorderStyle savedBorder; bool begun, parked;
        double ox, oy; Thread pump; volatile bool running; int pending;
        // 네 조각이 앉는 자리의 순서: 이웃끼리 → 반쪽끼리 → 거울 → 한 칸씩 돌기 → 가운데만
        static readonly int[][] Seats = { new[] { 0, 1, 2, 3 }, new[] { 1, 0, 3, 2 }, new[] { 2, 3, 0, 1 }, new[] { 3, 2, 1, 0 }, new[] { 0, 3, 2, 1 }, new[] { 1, 0, 3, 2 }, new[] { 3, 1, 2, 0 } };
        double swapFrom; int seat;
        Piece[] pieces; bool merging; Stopwatch mergeAt;
        Proxy flip; Stopwatch flipAt; int flipMs;
        IconDance icons; Wall wall; Memo memo; bool tray;

        sealed class Clock { public double Spb, Beat0; public readonly Stopwatch W = Stopwatch.StartNew(); public double Beat => Beat0 + W.Elapsed.TotalMilliseconds / Spb; }

        public Stunts(Form main) { this.main = main; }
        public bool Moving => begun;

        public void Message(string text)
        {
            var a = text.Split('|');
            switch (a[0])
            {
                case "begin": Begin(a[1].Split(',')); break;
                case "on": On(a); break;
                case "off": Off(a[1]); break;
                case "flip": Flip(int.Parse(a[1])); break;
                case "call": Call(int.Parse(a[1])); break;
                case "hit": case "miss": Hit(int.Parse(a[1]), a[0] == "hit"); break;
                case "type": memo?.Type(Uri.UnescapeDataString(a[1])); break;
                case "stop": Stop(); break;
                case "end": End(); break;
            }
        }

        void Begin(string[] kinds)
        {
            if (!begun)
            {
                begun = true; savedState = main.WindowState; savedBorder = main.FormBorderStyle;
                saved = main.WindowState == FormWindowState.Normal ? main.Bounds : main.RestoreBounds;
                var scr = Screen.FromControl(main);
                if (main.WindowState != FormWindowState.Normal || main.FormBorderStyle == FormBorderStyle.None) { main.WindowState = FormWindowState.Normal; main.FormBorderStyle = FormBorderStyle.Sizable; }
                // 움직일 자리가 있도록 화면보다 조금 작게
                var a = scr.WorkingArea; int w = Math.Min(saved.Width, a.Width * 62 / 100), h = Math.Min(saved.Height, a.Height * 76 / 100);
                main.Bounds = new Rectangle(a.X + (a.Width - w) / 2, a.Y + (a.Height - h) / 2, w, h);
            }
            home = main.Bounds; ox = oy = 0;
            if (kinds.Contains("memo") && memo == null) memo = Memo.Prepare();
            running = true;
            if (pump == null) { pump = new Thread(Pump) { IsBackground = true, Name = "stunts" }; pump.Start(); }
        }

        /// <summary>화면 갱신에 맞춰 UI 스레드에 한 장씩만 요청한다.</summary>
        void Pump()
        {
            while (running)
            {
                if (DwmFlush() != 0) Thread.Sleep(15);
                if (Interlocked.CompareExchange(ref pending, 1, 0) != 0) continue;
                try { main.BeginInvoke((Action)(() => { try { if (running) Tick(); } finally { pending = 0; } })); } catch (InvalidOperationException) { return; }
            }
        }

        void On(string[] a)
        {
            if (!begun) return;
            var c = new Clock { Spb = Num(a[2]), Beat0 = Num(a[3]) }; var area = Screen.FromRectangle(home).WorkingArea;
            on[a[1]] = c; if (a[1] == "swap") swapFrom = Math.Floor(c.Beat0 / 4) * 4;
            switch (a[1])
            {
                case "split": case "swap": if (pieces == null || merging) Split(a[4]); break;
                case "icons": icons = icons ?? new IconDance(area, main.DeviceDpi / 96f); break;
                case "wall": wall = wall ?? new Wall(c.Spb, c.Beat0); break;
                case "memo": memo?.Show(home, area); break;
                case "toast": Notify("메아리가 도착했습니다", "들은 그대로 답장하세요"); break;
            }
        }

        void Off(string k)
        {
            on.Remove(k);
            switch (k)
            {
                case "split": case "swap": if (pieces != null && !on.ContainsKey("split") && !on.ContainsKey("swap")) { merging = true; mergeAt = Stopwatch.StartNew(); } break;
                case "icons": icons?.Leave(); break;
                case "wall": wall?.Dispose(); wall = null; break;
                case "memo": memo?.Hide(); break;
                case "toast": foreach (var t in toasts) t.Leave(); Untray(); break;
            }
        }

        // ── 창 ──
        void Park() { if (parked) return; parked = true; SetWindowPos(main.Handle, IntPtr.Zero, home.X, SystemInformation.VirtualScreen.Bottom + 60, 0, 0, NOSIZE | NOZORDER | NOACTIVATE); }
        void Unpark() { if (!parked) return; parked = false; Place(); }
        void Place() { if (!parked) SetWindowPos(main.Handle, IntPtr.Zero, home.X + (int)Math.Round(ox), home.Y + (int)Math.Round(oy), 0, 0, NOSIZE | NOZORDER | NOACTIVATE); }

        void Split(string spec)
        {
            DropPieces(); var o = main.PointToScreen(Point.Empty); var area = Screen.FromRectangle(home).WorkingArea;
            var r = spec.Split(';').Select(s => s.Split(',').Select(int.Parse).ToArray()).ToArray(); int w = r[0][2], gap = Math.Min(w * 6 / 10, (area.Width - w * 4) / 5);
            pieces = r.Select((c, i) => new Piece(main.Handle, new Rectangle(c[0], c[1], c[2], c[3]), Keys[i], new Point(o.X + c[0], o.Y + c[1]),
                new Point(area.X + area.Width / 2 + (int)((i - 1.5) * (w + gap)) - w / 2, o.Y))).ToArray();
            seat = w + gap; merging = false; Park();
        }
        void DropPieces() { if (pieces == null) return; foreach (var p in pieces) p.Dispose(); pieces = null; merging = false; }

        void Flip(int ms)
        {
            if (!begun || pieces != null) return;
            DropFlip(); ox = oy = 0; Unpark(); Place();
            flip = new Proxy(main.Handle); flipMs = ms; flipAt = Stopwatch.StartNew(); Park();
        }
        void DropFlip() { flip?.Dispose(); flip = null; }

        void Hit(int lane, bool ok)
        {
            if (pieces != null) pieces[lane].Kick = ok ? 1 : -1;
            if (ok) { icons?.Hit(lane); wall?.Hit(lane); }
            if (on.ContainsKey("sway")) swayKick = ok ? 1 : 0;
            var t = toasts.FirstOrDefault(x => x.LaneNo == lane && !x.Leaving && x.Ready); if (ok) t?.Answer();
        }
        double swayKick;

        void Tick()
        {
            // 흔들기: 박마다 뛰고 두 박에 걸쳐 좌우로
            double tx = 0, ty = 0;
            if (on.TryGetValue("sway", out var s))
            {
                double b = s.Beat; tx = Math.Sin(b * Math.PI / 2) * home.Width * .13; ty = -Math.Abs(Math.Sin(b * Math.PI)) * home.Height * .09 + swayKick * 10; swayKick *= .8;
            }
            ox += (tx - ox) * .3; oy += (ty - oy) * .3; if (Math.Abs(ox) + Math.Abs(oy) > .4 || s != null) Place();

            if (pieces != null)
            {
                bool swap = on.TryGetValue("swap", out var c); if (!swap) on.TryGetValue("split", out c); double b = c?.Beat ?? 0;
                // 네 박마다 다음 자리로. 첫 박 동안 위아래로 비켜 가며 서로 교차한다
                int turn = swap ? (int)Math.Floor((b - swapFrom) / 4) : 0; double q = swap ? Math.Min(1, (b - swapFrom) / 4 % 1 * 4 / 1.3) : 1; q = q * q * (3 - 2 * q); if (turn < 1) { turn = 0; q = 1; }
                for (int i = 0; i < 4; i++)
                {
                    int now = Seats[turn % Seats.Length][i], was = Seats[turn == 0 ? 0 : (turn - 1) % Seats.Length][i];
                    double x = was + (now - was) * q - i, arc = -Math.Sign(now - was) * Math.Sin(q * Math.PI) * home.Height * (.07 + .04 * Math.Abs(now - was));
                    pieces[i].Step(merging ? 0 : 1, merging ? 0 : x * seat, merging ? 0 : Math.Sin(b * Math.PI + i * Math.PI) * 34 * (1 - Math.Sin(q * Math.PI)) + arc);
                }
                if (merging && mergeAt.ElapsedMilliseconds > 260) { Unpark(); if (mergeAt.ElapsedMilliseconds > 330) DropPieces(); }
            }
            if (flip != null)
            {
                double k = flipAt.ElapsedMilliseconds / (double)flipMs;
                if (k < 1) flip.Squash(Math.Abs(Math.Cos(k * Math.PI))); else { flip.Squash(1); Unpark(); if (k > 1.2) DropFlip(); }
            }
            icons?.Step(on.TryGetValue("icons", out var ic) ? ic.Beat : 0, new Rectangle(home.X + (int)ox, home.Y + (int)oy, home.Width, home.Height)); if (icons != null && icons.Gone) { icons.Dispose(); icons = null; }
            var a = Screen.FromRectangle(home).WorkingArea; int y = a.Bottom - (int)(150 * main.DeviceDpi / 96f);   // 아래쪽은 진짜 Windows 알림 자리
            for (int i = toasts.Count - 1; i >= 0; i--) { var t = toasts[i]; if (t.Done) { t.Dispose(); toasts.RemoveAt(i); } }
            for (int i = toasts.Count - 1; i >= 0; i--) { y -= toasts[i].Height + 10; toasts[i].Step(a.Right, y); }
        }

        // ── 알림 ──
        void Call(int lane)
        {
            if (!on.ContainsKey("toast")) return;
            foreach (var old in toasts.Where(t => !t.Leaving && t.Age > 3200)) old.Leave();
            toasts.Add(new Toast(lane, Keys[lane], main.DeviceDpi / 96f));
        }
        NOTIFY Tray() => new NOTIFY { Size = System.Runtime.InteropServices.Marshal.SizeOf(typeof(NOTIFY)), Wnd = main.Handle, Id = 7, Icon = main.Icon.Handle, Tip = "RhythmNow" };
        void Notify(string title, string text)
        {
            Untray(); var n = Tray(); n.Flags = 2 | 4; tray = Shell_NotifyIcon(0, ref n);
            n.Flags = 0x10; n.Title = title; n.Info = text; n.InfoFlags = 0x4 | 0x10 | 0x20; n.Balloon = main.Icon.Handle; Shell_NotifyIcon(1, ref n);   // 소리 없이
        }
        void Untray() { if (!tray) return; tray = false; var n = Tray(); Shell_NotifyIcon(2, ref n); }

        // ── 정리 ──
        /// <summary>일시정지: 기믹 창을 모두 치우고 본래 창을 제자리에.</summary>
        public void Stop()
        {
            if (!begun) return;
            on.Clear(); ox = oy = 0; parked = false; Place(); DropPieces(); DropFlip();
            foreach (var t in toasts) t.Dispose(); toasts.Clear(); Untray();
            icons?.Dispose(); icons = null; wall?.Dispose(); wall = null; memo?.Hide();
        }
        public void End()
        {
            if (!begun) return;
            Stop(); running = false; pump?.Join(200); pump = null; memo?.Dispose(); memo = null; begun = false;
            main.Bounds = saved; if (savedBorder == FormBorderStyle.None) main.FormBorderStyle = savedBorder; main.WindowState = savedState;
        }
        public void Dispose() => End();
        static double Num(string s) => double.Parse(s, System.Globalization.CultureInfo.InvariantCulture);
    }

    /// <summary>포커스를 받지 않는 항상 위 창</summary>
    class QuietForm : Form
    {
        protected int Ex = 0x08000000 | 0x80 | 0x8;   // NOACTIVATE | TOOLWINDOW | TOPMOST
        public QuietForm() { ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; AutoScaleMode = AutoScaleMode.None; BackColor = Stunts.Ink; }
        protected override bool ShowWithoutActivation => true;
        protected override CreateParams CreateParams { get { var p = base.CreateParams; p.ExStyle |= Ex; return p; } }
        protected override void WndProc(ref Message m) { if (m.Msg == 0x21) { m.Result = (IntPtr)3; return; } base.WndProc(ref m); }   // MA_NOACTIVATE
        public new void Move(int x, int y) => SetWindowPos(Handle, IntPtr.Zero, x, y, 0, 0, NOSIZE | NOZORDER | NOACTIVATE);
        public void Reveal() => SetWindowPos(Handle, TOPMOST, 0, 0, 0, 0, NOSIZE | NOMOVE | NOACTIVATE | SHOW);
    }

    /// <summary>레인 하나를 비추는 조각 창 (DWM 실시간 축소판)</summary>
    sealed class Piece : QuietForm
    {
        readonly IntPtr thumb; readonly Point from, to; double k, bob, kick, slide; public double Kick { set { kick = value; } }
        public Piece(IntPtr src, Rectangle crop, string name, Point client, Point spread)
        {
            Ex = 0x08000000 | 0x8; Text = name; FormBorderStyle = FormBorderStyle.FixedSingle; ControlBox = false; ClientSize = crop.Size;
            int dark = 1; DwmSetWindowAttribute(Handle, 20, ref dark, 4);
            var o = PointToScreen(Point.Empty); from = new Point(client.X - (o.X - Left), client.Y - (o.Y - Top)); to = new Point(spread.X - (o.X - Left), spread.Y - (o.Y - Top)); Move(from.X, from.Y);
            if (DwmRegisterThumbnail(Handle, src, out thumb) == 0)
            {
                var p = new THUMB { Flags = 1 | 2 | 8 | 16, Dest = new RECT(0, 0, crop.Width, crop.Height), Source = new RECT(crop.Left, crop.Top, crop.Right, crop.Bottom), Visible = true, ClientOnly = true };
                DwmUpdateThumbnailProperties(thumb, ref p);
            }
            Reveal();
        }
        public void Step(double target, double dx, double y)
        {
            slide += (dx - slide) * .45; k += (target - k) * .16; bob += (y - bob) * .3; int side = 0; if (kick < 0) side = (int)(Math.Sin(kick * 40) * 14);
            Move((int)Math.Round(from.X + (to.X - from.X) * k + slide * k) + side, (int)Math.Round(from.Y + (to.Y - from.Y) * k + bob * k + Math.Max(0, kick) * 16)); kick *= .82; if (Math.Abs(kick) < .02) kick = 0;
        }
        protected override void Dispose(bool d) { if (thumb != IntPtr.Zero) DwmUnregisterThumbnail(thumb); base.Dispose(d); }
    }

    /// <summary>창 전체(제목 표시줄 포함)를 비추는 대역. 세로로 접었다 펴서 뒤집는다.</summary>
    sealed class Proxy : QuietForm
    {
        readonly IntPtr thumb; readonly int w, h;
        public Proxy(IntPtr src)
        {
            FormBorderStyle = FormBorderStyle.None; BackColor = Color.Black; Ex |= 0x80000;
            if (DwmGetWindowAttribute(src, 9, out var r, 16) != 0) GetWindowRect(src, out r);
            w = r.R - r.L; h = r.B - r.T; Bounds = new Rectangle(r.L, r.T, w, h);
            SetLayeredWindowAttributes(Handle, 0, 255, 1);   // 검은 여백은 투명하게
            DwmRegisterThumbnail(Handle, src, out thumb); Squash(1); Reveal();
        }
        public void Squash(double k)
        {
            int hh = Math.Max(2, (int)(h * k)), y = (h - hh) / 2;
            var p = new THUMB { Flags = 1 | 8, Dest = new RECT(0, y, w, y + hh), Visible = true }; if (thumb != IntPtr.Zero) DwmUpdateThumbnailProperties(thumb, ref p);
        }
        protected override void Dispose(bool d) { if (thumb != IntPtr.Zero) DwmUnregisterThumbnail(thumb); base.Dispose(d); }
    }

    /// <summary>메아리의 '부르기' 가 도착하는 우측 하단 알림</summary>
    sealed class Toast : QuietForm
    {
        public readonly int LaneNo; readonly string key; readonly float s; readonly Stopwatch t = Stopwatch.StartNew(); double x = 1, yy = double.NaN; bool ok;
        public bool Leaving { get; private set; } public bool Done => Leaving && x > .98; public long Age => t.ElapsedMilliseconds; public bool Ready => Age > 400;
        public Toast(int lane, string key, float scale)
        {
            LaneNo = lane; this.key = key; s = scale; FormBorderStyle = FormBorderStyle.None; Size = new Size((int)(300 * s), (int)(74 * s)); BackColor = Color.FromArgb(32, 34, 40); DoubleBuffered = true; Location = new Point(-9999, 0);
            int round = 2; DwmSetWindowAttribute(Handle, 33, ref round, 4); Reveal();
        }
        public void Answer() { ok = true; Invalidate(); Leave(); }
        public new void Leave() => Leaving = true;
        public void Step(int right, int y) { x += ((Leaving && (!ok || Age > 0) ? 1 : 0) - x) * (Leaving ? .12 : .3); yy = double.IsNaN(yy) ? y : yy + (y - yy) * .3; Move(right - (int)((Width + 14 * s) * (1 - x)), (int)yy); }
        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias; g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;
            using (var b = new SolidBrush(Stunts.Lane[LaneNo])) Shapes.Fill(g, b, LaneNo, 38 * s, 37 * s, 17 * s);
            using (var f = new Font("Segoe UI", 15 * s, FontStyle.Bold, GraphicsUnit.Pixel)) using (var f2 = new Font("Malgun Gothic", 13 * s, GraphicsUnit.Pixel)) using (var dim = new SolidBrush(Color.FromArgb(170, 175, 185)))
            { g.DrawString(ok ? key + "  답장함" : key, f, Brushes.White, 70 * s, 15 * s); g.DrawString("RhythmNow", f2, dim, 70 * s, 37 * s); }
        }
    }

    static class Shapes
    {
        public static void Fill(Graphics g, Brush b, int lane, float x, float y, float r)
        {
            if (lane == 0) g.FillPolygon(b, new[] { new PointF(x, y - r), new PointF(x + r, y), new PointF(x, y + r), new PointF(x - r, y) });
            else if (lane == 1) g.FillEllipse(b, x - r * .9f, y - r * .9f, r * 1.8f, r * 1.8f);
            else if (lane == 2) g.FillRectangle(b, x - r * .8f, y - r * .8f, r * 1.6f, r * 1.6f);
            else g.FillPolygon(b, new[] { new PointF(x, y - r), new PointF(x + r, y + r * .8f), new PointF(x - r, y + r * .8f) });
        }
    }
}
