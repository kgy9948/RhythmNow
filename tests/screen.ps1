# 화면 시험: 구간마다 소리 없이 자동 연주시키고, 게임이 띄운 창 영역만 캡처한다 (다른 창은 검게 지움)
param([string]$Out, [string]$Data, [int[]]$Sections = @(2,3,4,5,7,8), [string]$Exe = "$PSScriptRoot\..\dev\RhythmNow.exe", [double[]]$At = @(1.5, 4))
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
Add-Type -ReferencedAssemblies System.Drawing, System.Windows.Forms @'
using System;using System.Collections.Generic;using System.Diagnostics;using System.Drawing;using System.Linq;using System.Runtime.InteropServices;using System.Text;
public class Shot{ public struct R{public int L,T,Rt,B;} delegate bool P(IntPtr h,IntPtr l);
[DllImport("user32.dll")]static extern bool SetProcessDpiAwarenessContext(IntPtr v);[DllImport("user32.dll")]static extern bool EnumWindows(P p,IntPtr l);[DllImport("user32.dll")]static extern bool EnumChildWindows(IntPtr h,P p,IntPtr l);
[DllImport("user32.dll")]static extern bool IsWindowVisible(IntPtr h);[DllImport("user32.dll")]static extern bool GetWindowRect(IntPtr h,out R r);[DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
[DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int GetClassName(IntPtr h,StringBuilder s,int n);[DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int GetWindowText(IntPtr h,StringBuilder s,int n);
[DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();[DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern IntPtr FindWindow(string c,string t);
public static void Aware(){SetProcessDpiAwarenessContext((IntPtr)(-4));}
static HashSet<uint> Pids(int pid){var s=new HashSet<uint>{(uint)pid};foreach(var p in Process.GetProcessesByName("notepad")){try{if(p.MainModule.FileName.Contains("RhythmNow"))s.Add((uint)p.Id);}catch{}}return s;}
[DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern IntPtr SendMessage(IntPtr h,uint m,IntPtr w,StringBuilder l);
static string Memo(IntPtr top){string r="";EnumChildWindows(top,(c,l)=>{var a=new StringBuilder(40);GetClassName(c,a,40);if(a.ToString()=="Edit"){var t=new StringBuilder(500);SendMessage(c,0xD,(IntPtr)500,t);r=t.ToString().Replace("\r\n","/");}return true;},IntPtr.Zero);return r;}
static string N(IntPtr h){var a=new StringBuilder(60);var b=new StringBuilder(60);GetClassName(h,a,60);GetWindowText(h,b,60);return (a.ToString().StartsWith("WindowsForms")?"WF":a.ToString())+"'"+b+"'";}
public static string Take(int pid,string file){var ids=Pids(pid);var rs=new List<Rectangle>();var log=new List<string>();
EnumWindows((h,l)=>{uint p;GetWindowThreadProcessId(h,out p);if(ids.Contains(p)&&IsWindowVisible(h)){R r;GetWindowRect(h,out r);var q=Rectangle.FromLTRB(r.L,r.T,r.Rt,r.B);rs.Add(q);log.Add(N(h)+(N(h).StartsWith("Notepad")?"["+Memo(h)+"]":"")+q.X+","+q.Y+" "+q.Width+"x"+q.Height);}return true;},IntPtr.Zero);
string wall="";EnumChildWindows(FindWindow("Progman",null),(h,l)=>{uint p;GetWindowThreadProcessId(h,out p);if(ids.Contains(p)&&IsWindowVisible(h)){R r;GetWindowRect(h,out r);wall=" WALL "+r.L+","+r.T+" "+(r.Rt-r.L)+"x"+(r.B-r.T);}return true;},IntPtr.Zero);
uint fg;GetWindowThreadProcessId(GetForegroundWindow(),out fg);
var s=System.Windows.Forms.Screen.PrimaryScreen.Bounds;using(var a=new Bitmap(s.Width,s.Height))using(var o=new Bitmap(s.Width,s.Height)){using(var g=Graphics.FromImage(a))g.CopyFromScreen(s.X,s.Y,0,0,s.Size);using(var g=Graphics.FromImage(o)){g.Clear(Color.Black);foreach(var q in rs)g.DrawImage(a,q,new Rectangle(q.X-s.X,q.Y-s.Y,q.Width,q.Height),GraphicsUnit.Pixel);}using(var t=new Bitmap(o,s.Width/2,s.Height/2))t.Save(file);}
var many=log.GroupBy(x=>x.Split('\'')[0]).Select(x=>x.Count()>6?x.Key+" x"+x.Count():string.Join(" | ",x));return "focus="+(fg==pid?"game":ids.Contains(fg)?"MEMO":"other")+wall+" :: "+string.Join(" | ",many);}}
'@
[Shot]::Aware()
foreach ($n in $Sections) {
  $p = Start-Process $Exe -ArgumentList '--demo', "outside,$n", '--data', $Data -PassThru; $w = [Diagnostics.Stopwatch]::StartNew(); $i = 0
  while ($w.Elapsed.TotalSeconds -lt 20) { $p.Refresh(); if ($p.MainWindowTitle -like '*demo') { break }; Start-Sleep -Milliseconds 25 }; $w.Restart()   # 기믹이 시작된 순간부터 잰다
  foreach ($a in $At) { while ($w.Elapsed.TotalSeconds -lt $a) { Start-Sleep -Milliseconds 30 }; "[$n @$a] " + [Shot]::Take($p.Id, "$Out\s$n-$i.png"); $i++ }
  $p.Refresh(); $c = $p.CloseMainWindow(); $x = $p.WaitForExit(5000); if (-not $x) { Stop-Process -Id $p.Id -Confirm:$false }
  $left = @(Get-Process notepad -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*RhythmNow*' }).Count; "[$n] closed=$c exited=$x memoLeft=$left"
}
