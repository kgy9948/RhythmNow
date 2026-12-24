using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace RhythmNow
{
    static class Program
    {
        [STAThread]
        static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new GameWindow(args));
        }
    }

    /// <summary>게임(web 폴더)을 띄우는 창. F11 전체 화면.</summary>
    sealed class GameWindow : Form
    {
        const string Host = "rhythmnow.example";   // 옛 이름 그대로: 곡 · 기록이 이 주소에 묶여 저장됨 (바꾸면 모두 사라져 보임)
        readonly WebView2 view = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(15, 16, 19) };
        readonly Stunts stunts; readonly string demo, dataDir;   // --demo 곡,구간 : 소리 없이 그 구간부터 자동 연주 (시험용)
        FormWindowState before;
        protected override bool ShowWithoutActivation => demo != null;

        public GameWindow(string[] args)
        {
            for (int i = 0; i + 1 < args.Length; i++) { if (args[i] == "--demo") demo = args[i + 1]; if (args[i] == "--data") dataDir = args[i + 1]; }
            stunts = new Stunts(this);
            Text = "RhyMiX";

            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            BackColor = Color.FromArgb(15, 16, 19);
            StartPosition = FormStartPosition.CenterScreen;
            var area = Screen.PrimaryScreen.WorkingArea;
            Size = new Size(Math.Min(1280, area.Width), Math.Min(820, area.Height));
            MinimumSize = new Size(420, 560);
            if (demo != null) { TopMost = true; StartPosition = FormStartPosition.Manual; Location = new Point(area.X + (area.Width - Width) / 2, area.Y + (area.Height - Height) / 2); }
            Controls.Add(view);
            Load += (s, e) => Start();
            FormClosing += (s, e) => stunts.Dispose();
        }

        /// <summary>곡 · 기록 폴더. 이름이 바뀌기 전(RhythmNow)의 폴더가 있으면 옮기지 않고 그대로 씀</summary>
        static string DataFolder()
        {
            string l = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), old = Path.Combine(l, "RhythmNow"), now = Path.Combine(l, "RhyMiX");
            return Directory.Exists(old) ? old : now;
        }

        async void Start()
        {
            try
            {
                var data = dataDir ?? (File.Exists(Path.Combine(Application.StartupPath, "portable.txt")) ? Path.Combine(Application.StartupPath, "data") : null) ?? DataFolder();
                var env = await CoreWebView2Environment.CreateAsync(null, data, new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required --disable-features=CalculateNativeWinOcclusion --disable-backgrounding-occluded-windows --disable-renderer-backgrounding"));
                await view.EnsureCoreWebView2Async(env);
                var core = view.CoreWebView2;
                core.Settings.AreDevToolsEnabled = core.Settings.AreDefaultContextMenusEnabled = core.Settings.IsStatusBarEnabled = core.Settings.IsZoomControlEnabled = false;
                core.Settings.AreBrowserAcceleratorKeysEnabled = false;
                core.SetVirtualHostNameToFolderMapping(Host, Path.Combine(Application.StartupPath, "web"), CoreWebView2HostResourceAccessKind.DenyCors);
                core.WebMessageReceived += (s, e) => { if (e.Source.StartsWith("https://" + Host + "/", StringComparison.Ordinal)) { var m = e.TryGetWebMessageAsString(); if (m == "quit") { BeginInvoke((Action)Close); return; } if (m.StartsWith("open|https://pixabay.com/music/", StringComparison.Ordinal) && Uri.TryCreate(m.Substring(5), UriKind.Absolute, out var link) && link.Host == "pixabay.com") { try { System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(link.AbsoluteUri) { UseShellExecute = true }); } catch (System.ComponentModel.Win32Exception) { } return; } if (m == "full") { if (!stunts.Moving) ToggleFull(); return; } stunts.Message(m); if (demo != null && (m.StartsWith("on|") || m.StartsWith("flip|"))) Text = "RhyMiX demo"; } };
                core.NewWindowRequested += (s, e) => e.Handled = true;
                core.NavigationStarting += (s, e) => { if (!e.Uri.StartsWith("https://" + Host + "/", StringComparison.Ordinal)) e.Cancel = true; };
                view.KeyDown += (s, e) => { if (e.KeyCode == Keys.F11 && !stunts.Moving) { ToggleFull(); e.Handled = true; } };
                core.Navigate("https://" + Host + "/index.html" + (demo == null ? "" : "#demo=" + demo));
                if (demo == null) view.Focus();
            }
            catch (WebView2RuntimeNotFoundException)
            {
                MessageBox.Show(this, "Microsoft Edge WebView2 런타임이 필요합니다. Microsoft 사이트에서 설치한 뒤 다시 실행해 주세요.\r\n\r\nThe Microsoft Edge WebView2 Runtime is required.", "RhyMiX", MessageBoxButtons.OK, MessageBoxIcon.Information);
                Close();
            }
            catch (Exception ex)
            {
                MessageBox.Show(this, ex.Message, "RhyMiX", MessageBoxButtons.OK, MessageBoxIcon.Error);
                Close();
            }
        }

        void ToggleFull()
        {
            if (FormBorderStyle == FormBorderStyle.None) { FormBorderStyle = FormBorderStyle.Sizable; WindowState = before; }
            else { before = WindowState; WindowState = FormWindowState.Normal; FormBorderStyle = FormBorderStyle.None; WindowState = FormWindowState.Maximized; }
        }
    }
}
