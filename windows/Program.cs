using System.Diagnostics;
using System.IO.Pipes;
using System.Security.Principal;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal static class Program
{
    internal const string Host = "gurbani.app.local";
    internal const string Product = "Gurbani Search";
    internal const string Version = "2026.12.23.1";
    internal static readonly Dictionary<string, (string Page, string Title)> Views = new(StringComparer.OrdinalIgnoreCase)
    {
        ["controller"] = ("index.html", "Controller"),
        ["searcher"] = ("searcher.html", "Gurbani Searcher"),
        ["book"] = ("book.html", "Granth View"),
        ["projection"] = ("projection.html", "Projection View"),
        ["camera"] = ("camera.html", "Camera"),
        ["sangat"] = ("sangat.html", "Sangat View"),
        ["obs"] = ("obs.html", "OBS View"),
        ["monitor"] = ("monitor.html", "Screen Monitor")
    };

    [STAThread]
    private static int Main(string[] args)
    {
        Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        var role = (args.FirstOrDefault(a => Views.ContainsKey(a)) ?? "controller").ToLowerInvariant();
        var smoke = Array.IndexOf(args, "--self-test");
        if (smoke >= 0 && smoke+1 < args.Length)
        {
            using var test = new DesktopSession(role, null, args[smoke+1]);
            Application.Run(test);
            return test.TestPassed ? 0 : 1;
        }
        var user = WindowsIdentity.GetCurrent().User?.Value ?? Environment.UserName;
        var pipe = "GurbaniDesktop-" + user;
        using var instance = new Mutex(true, @"Local\" + pipe, out var owns);
        if (!owns)
        {
            // A second shortcut launch asks the running application to open/activate the view.
            try
            {
                using var client = new NamedPipeClientStream(".", pipe, PipeDirection.Out);
                client.Connect(3500);
                using var writer = new StreamWriter(client) { AutoFlush = true };
                writer.WriteLine(role);
                return 0;
            }
            catch
            {
                MessageBox.Show("Gurbani is already running. Open it from the Windows taskbar, or close it before trying again.",
                    Product, MessageBoxButtons.OK, MessageBoxIcon.Information);
                return 1;
            }
        }
        try
        {
            using var session = new DesktopSession(role, pipe, null);
            Application.Run(session);
            return 0;
        }
        finally { instance.ReleaseMutex(); }
    }
}

internal sealed class DesktopSession : ApplicationContext
{
    private readonly List<DesktopWindow> windows = new();
    private readonly CancellationTokenSource shutdown = new();
    private readonly string profile;
    private readonly string? pipeName;
    private readonly string? smokeFile;
    private Task<CoreWebView2Environment>? environment;
    private DesktopWindow? primary;
    private bool exiting;
    private bool disposed;
    private readonly Dictionary<string, WindowPlacement> placements = new();
    internal bool TestPassed { get; private set; }
    internal string Assets { get; } = Path.Combine(AppContext.BaseDirectory, "web");
    private string PlacementPath => Path.Combine(profile, "window-layout.json");

    internal DesktopSession(string initial, string? pipe, string? testFile)
    {
        pipeName = pipe;
        smokeFile = testFile;
        profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "Gurbani", testFile is null ? "DesktopWebView" : "SmokeTest-" + Guid.NewGuid().ToString("N"));
        if (testFile is null)
        {
            try
            {
                foreach (var (k, v) in JsonSerializer.Deserialize<Dictionary<string, WindowPlacement>>(
                    File.ReadAllText(PlacementPath)) ?? new()) placements[k] = v;
            } catch { }
        }
        primary = MakeWindow(initial, false);
        primary.Shown += (_, _) =>
        {
            if (pipeName is not null) _ = ListenAsync();
            if (smokeFile is not null) _ = SmokeTestAsync();
        };
        primary.Show();
    }

    internal Task<CoreWebView2Environment> EnvironmentAsync()
    {
        if (environment is null || environment.IsFaulted || environment.IsCanceled)
        {
            Directory.CreateDirectory(profile);
            environment = CoreWebView2Environment.CreateAsync(userDataFolder: profile);
        }
        return environment;
    }

    internal DesktopWindow OpenView(string role)
    {
        if (exiting) throw new InvalidOperationException("Gurbani is closing.");
        var existing = windows.FirstOrDefault(w => !w.IsDisposed && !w.IsClosing && w.Role == role);
        if (existing is not null) { existing.BringForward(); return existing; }
        var window = MakeWindow(role, false);
        window.Show();
        return window;
    }

    internal DesktopWindow MakePopup(string role)
    {
        if (exiting) throw new InvalidOperationException("Gurbani is closing.");
        var window = MakeWindow(role, true);
        window.Show();
        return window;
    }

    private DesktopWindow MakeWindow(string role, bool popup)
    {
        var window = new DesktopWindow(this, role, popup);
        windows.Add(window);
        window.FormClosed += (_, _) =>
        {
            windows.Remove(window);
            if (ReferenceEquals(window, primary)) CloseAll();
            else if (windows.Count == 0) ExitThread();
        };
        return window;
    }

    internal void CloseAll()
    {
        if (exiting) return;
        exiting = true;
        shutdown.Cancel();
        foreach (var window in windows.ToArray())
            if (!window.IsDisposed && !window.IsClosing) window.Close();
        ExitThread();
    }

    internal WindowPlacement? Placement(string role) => placements.GetValueOrDefault(role);
    internal void SavePlacement(string role, Rectangle bounds, bool maximized)
    {
        if (smokeFile is not null || bounds.Width < 100 || bounds.Height < 100) return;
        placements[role] = new WindowPlacement(bounds.X, bounds.Y, bounds.Width, bounds.Height, maximized);
        try
        {
            Directory.CreateDirectory(profile);
            var temp = PlacementPath + ".tmp";
            File.WriteAllText(temp, JsonSerializer.Serialize(placements));
            File.Move(temp, PlacementPath, true);
        } catch { /* a read-only preferences directory must not prevent closing */ }
    }

    private async Task ListenAsync()
    {
        while (!shutdown.IsCancellationRequested)
        {
            try
            {
                using var pipe = new NamedPipeServerStream(pipeName!, PipeDirection.In, 1,
                    PipeTransmissionMode.Byte, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
                await pipe.WaitForConnectionAsync(shutdown.Token);
                using var reader = new StreamReader(pipe);
                var role = await reader.ReadLineAsync(shutdown.Token);
                if (role is not null && Program.Views.ContainsKey(role) && !exiting)
                    OpenView(role.ToLowerInvariant());
            }
            catch (OperationCanceledException) { return; }
            catch (Exception) { if (shutdown.IsCancellationRequested) return; await Task.Delay(200); }
        }
    }

    private async Task SmokeTestAsync()
    {
        try
        {
            if (!await primary!.Loaded.WaitAsync(TimeSpan.FromSeconds(45))) throw new Exception("Controller failed to load");
            var projection = OpenView("projection");
            if (!ReferenceEquals(projection, OpenView("projection"))) throw new Exception("Duplicate projection window");
            if (!await projection.Loaded.WaitAsync(TimeSpan.FromSeconds(45))) throw new Exception("Projection failed to load");
            projection.SetFullScreen(true);
            if (!projection.IsFullScreen) throw new Exception("Fullscreen failed");
            projection.SetFullScreen(false);
            projection.Close();
            if (windows.Contains(projection)) throw new Exception("Projection did not close");
            var book = OpenView("book");
            if (!await book.Loaded.WaitAsync(TimeSpan.FromSeconds(45))) throw new Exception("Book failed to load");
            primary.Close();
            if (windows.Count != 0) throw new Exception("Closing primary left other windows open");
            File.WriteAllText(smokeFile!, "PASS: Controller, Projection, Granth View, duplicate prevention, fullscreen, close all");
            TestPassed = true;
        }
        catch (Exception error)
        {
            File.WriteAllText(smokeFile!, "FAIL: " + error);
        }
        finally { CloseAll(); }
    }
    protected override void Dispose(bool disposing)
    {
        if (disposing && !disposed) { disposed = true; shutdown.Cancel(); shutdown.Dispose(); }
        base.Dispose(disposing);
    }
}

internal sealed record WindowPlacement(int X, int Y, int Width, int Height, bool Maximized);

internal sealed class DesktopWindow : Form
{
    private readonly DesktopSession session;
    private readonly bool popup;
    private readonly MenuStrip menu = new();
    private readonly StatusStrip status = new();
    private readonly ToolStripStatusLabel message = new() { Spring = true, TextAlign = ContentAlignment.MiddleLeft };
    private readonly ToolStripStatusLabel edition = new() { Text = Program.Version };
    private readonly Panel body = new() { Dock = DockStyle.Fill };
    private readonly Panel errorPanel = new() { Dock = DockStyle.Fill, Visible = false, Padding = new Padding(24), BackColor = Color.White };
    private readonly Label errorLabel = new() { Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleCenter, Font = new Font("Segoe UI", 11) };
    private WebView2? web;
    private TaskCompletionSource<bool> loaded = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private TaskCompletionSource<CoreWebView2?> initialized = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private bool busy, fullScreen, fromWebFullScreen;
    private Rectangle previousBounds;
    private FormWindowState previousState;
    private string role;
    private string? lastLocalUri;
    internal string Role => role;
    internal Task<bool> Loaded => loaded.Task;
    internal Task<CoreWebView2?> Initialized => initialized.Task;
    internal bool IsClosing { get; private set; }
    internal bool IsFullScreen => fullScreen;

    internal DesktopWindow(DesktopSession session, string role, bool popup)
    {
        this.session = session;
        this.role = role;
        this.popup = popup;
        AutoScaleMode = AutoScaleMode.Dpi;
        Font = new Font("Segoe UI", 10f);
        Icon = System.Drawing.Icon.ExtractAssociatedIcon(Environment.ProcessPath!) ?? SystemIcons.Application;
        StartPosition = FormStartPosition.CenterScreen;
        Size = new Size(1200, 800);
        MinimumSize = new Size(640, 420);
        BackColor = Color.FromArgb(248, 248, 248);
        UpdateTitle();
        RestorePlacement();
        KeyPreview = true;
        BuildMenus();
        status.SizingGrip = false;
        status.Items.AddRange(new ToolStripItem[] { message, edition });
        var retry = new Button { Text = "Retry / Reload", Dock = DockStyle.Bottom, Height = 40 };
        retry.Click += async (_, _) => await RecoverAsync();
        var runtime = new LinkLabel { Text = "Get Microsoft Edge WebView2 Runtime", Dock = DockStyle.Bottom, Height = 32, TextAlign = ContentAlignment.MiddleCenter };
        runtime.LinkClicked += (_, _) => OpenExternal("https://developer.microsoft.com/microsoft-edge/webview2/");
        errorPanel.Controls.Add(errorLabel);
        errorPanel.Controls.Add(runtime);
        errorPanel.Controls.Add(retry);
        body.Controls.Add(errorPanel);
        Controls.Add(body);
        Controls.Add(status);
        Controls.Add(menu);
        MainMenuStrip = menu;
        Shown += async (_, _) => await InitializeAsync(!popup);
        Resize += (_, _) => { if (WindowState != FormWindowState.Minimized && !fullScreen) status.Visible = true; };
    }

    private void BuildMenus()
    {
        var file = new ToolStripMenuItem("&File");
        file.DropDownItems.Add(new ToolStripMenuItem("Close this window", null, (_,_) => Close(), Keys.Control | Keys.W));
        file.DropDownItems.Add(new ToolStripMenuItem("Exit Gurbani", null, (_,_) => session.CloseAll(), Keys.Control | Keys.Shift | Keys.Q));
        var view = new ToolStripMenuItem("&View");
        foreach (var (key, value) in Program.Views)
        {
            var selected = new ToolStripMenuItem(value.Title) { Tag = key };
            selected.Click += (_, _) => SwitchView(key);
            view.DropDownItems.Add(selected);
        }
        view.DropDownOpening += (_, _) =>
        {
            foreach (ToolStripMenuItem item in view.DropDownItems) item.Checked = Equals(item.Tag, role);
        };
        var window = new ToolStripMenuItem("&Window");
        var open = new ToolStripMenuItem("Open separate view");
        foreach (var (key, value) in Program.Views)
            open.DropDownItems.Add(value.Title, null, (_, _) => session.OpenView(key));
        window.DropDownItems.Add(open);
        window.DropDownItems.Add(new ToolStripSeparator());
        window.DropDownItems.Add(new ToolStripMenuItem("Full screen / Restore", null, (_, _) => SetFullScreen(!fullScreen), Keys.F11));
        window.DropDownItems.Add("Minimize", null, (_,_) => WindowState = FormWindowState.Minimized);
        window.DropDownItems.Add("Maximize / Restore", null, (_,_) => WindowState = WindowState == FormWindowState.Maximized ? FormWindowState.Normal : FormWindowState.Maximized);
        window.DropDownItems.Add(new ToolStripMenuItem("Reload", null, async (_, _) => await RecoverAsync(), Keys.Control | Keys.R));
        menu.Items.AddRange(new ToolStripItem[] { file, view, window });
    }

    internal void BringForward()
    {
        if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
        Show(); Activate(); BringToFront();
    }

    private void RestorePlacement()
    {
        var p = session.Placement(role);
        if (p is null) return;
        var r = new Rectangle(p.X, p.Y, Math.Max(640, p.Width), Math.Max(420, p.Height));
        var screen = Screen.AllScreens.FirstOrDefault(s => Rectangle.Intersect(s.WorkingArea, r).Width >= 100 &&
            Rectangle.Intersect(s.WorkingArea, r).Height >= 100);
        if (screen is null) return;
        var a = screen.WorkingArea;
        r.Width = Math.Min(r.Width, a.Width); r.Height = Math.Min(r.Height, a.Height);
        r.X = Math.Clamp(r.X, a.Left, a.Right-r.Width); r.Y = Math.Clamp(r.Y, a.Top, a.Bottom-r.Height);
        StartPosition = FormStartPosition.Manual;
        Bounds = r;
        if (p.Maximized) WindowState = FormWindowState.Maximized;
    }

    private void UpdateTitle() => Text = (Program.Views.TryGetValue(role, out var view) ? view.Title : "Gurbani") + " · " + Program.Product;
    private string RoleUri() => $"https://{Program.Host}/{Program.Views.GetValueOrDefault(role, Program.Views["controller"]).Page}";
    private static bool LocalUri(string uri) => Uri.TryCreate(uri, UriKind.Absolute, out var u) && u.Scheme == "https" && u.Host == Program.Host && u.IsDefaultPort;
    private static bool WebUri(string uri) => Uri.TryCreate(uri, UriKind.Absolute, out var u) && (u.Scheme == "https" || u.Scheme == "http");
    private static string RoleFor(string uri)
    {
        if (Uri.TryCreate(uri, UriKind.Absolute, out var u))
            foreach (var (key, view) in Program.Views)
                if (string.Equals(u.AbsolutePath, "/" + view.Page, StringComparison.OrdinalIgnoreCase)) return key;
        return "controller";
    }
    private void OpenExternal(string uri)
    {
        if (!WebUri(uri)) return;
        try { Process.Start(new ProcessStartInfo(uri) { UseShellExecute = true }); }
        catch (Exception e) { message.Text = "Cannot open browser: " + e.Message; }
    }

    private async Task InitializeAsync(bool navigate)
    {
        if (busy || IsClosing || IsDisposed) return;
        busy = true; message.Text = "Starting Gurbani…"; errorPanel.Visible = false;
        try
        {
            if (!File.Exists(Path.Combine(session.Assets, "data", "bundled-gurbani", "index.json")))
                throw new FileNotFoundException("Bundled Gurbani database is missing. Extract the full ZIP, or reinstall using the setup program.");
            var instance = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.White };
            web = instance;
            body.Controls.Add(instance);
            instance.BringToFront();
            var env = await session.EnvironmentAsync();
            if (IsClosing || IsDisposed || instance.IsDisposed) return;
            await instance.EnsureCoreWebView2Async(env);
            if (IsClosing || IsDisposed || instance.IsDisposed) return;
            var core = instance.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping(Program.Host, session.Assets, CoreWebView2HostResourceAccessKind.DenyCors);
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.NavigationStarting += (_, e) =>
            {
                if (IsClosing) { e.Cancel = true; return; }
                if (LocalUri(e.Uri) || e.Uri == "about:blank")
                {
                    if (LocalUri(e.Uri)) lastLocalUri = e.Uri;
                    message.Text = "Loading…"; return;
                }
                e.Cancel = true;
                if (e.IsUserInitiated && WebUri(e.Uri)) BeginInvoke(new Action(() => OpenExternal(e.Uri)));
            };
            core.NavigationCompleted += (_, e) =>
            {
                if (IsClosing) return;
                if (e.IsSuccess) { message.Text = "Ready · Offline database available"; loaded.TrySetResult(true); }
                else if (e.WebErrorStatus != CoreWebView2WebErrorStatus.OperationCanceled)
                { message.Text = "Page did not load · Ctrl+R to retry"; loaded.TrySetResult(false); }
            };
            core.NewWindowRequested += async (_, e) =>
            {
                if (IsClosing) { e.Handled = true; return; }
                if (!LocalUri(e.Uri) && e.Uri != "about:blank")
                {
                    e.Handled = true; if (WebUri(e.Uri)) OpenExternal(e.Uri); return;
                }
                var deferral = e.GetDeferral();
                DesktopWindow? child = null;
                try
                {
                    child = session.MakePopup(RoleFor(e.Uri));
                    var target = await child.Initialized.WaitAsync(TimeSpan.FromSeconds(30));
                    if (!IsClosing && target is not null) { e.NewWindow = target; e.Handled = true; }
                    else { e.Handled = true; child.Close(); }
                }
                catch { e.Handled = true; child?.Close(); }
                finally { deferral.Complete(); }
            };
            core.WindowCloseRequested += (_, _) => { if (!IsClosing && popup) BeginInvoke(new Action(Close)); };
            core.ContainsFullScreenElementChanged += (_, _) =>
            {
                if (IsClosing) return;
                if (core.ContainsFullScreenElement && !fullScreen) { fromWebFullScreen = true; SetFullScreen(true); }
                else if (!core.ContainsFullScreenElement && fromWebFullScreen) { fromWebFullScreen = false; SetFullScreen(false); }
            };
            core.ProcessFailed += (_, _) =>
            {
                if (!IsClosing) BeginInvoke(new Action(() => ShowError("The web view stopped unexpectedly. Click Retry to reopen this view.")));
            };
            core.WebMessageReceived += (_, e) =>
            {
                if (IsClosing || !LocalUri(e.Source)) return;
                string command;
                try { command = e.TryGetWebMessageAsString(); } catch { return; }
                switch (command)
                {
                    case "gurbani-desktop-fullscreen": BeginInvoke(new Action(() => SetFullScreen(!fullScreen))); break;
                    case "gurbani-desktop-escape": if (fullScreen) BeginInvoke(new Action(() => SetFullScreen(false))); break;
                    case "gurbani-desktop-reload": BeginInvoke(new Action(() => _ = RecoverAsync())); break;
                    case "gurbani-desktop-close": BeginInvoke(new Action(Close)); break;
                }
            };
            await core.AddScriptToExecuteOnDocumentCreatedAsync(@"addEventListener('keydown',function(e){if(e.repeat)return;let c='';
              if(e.key==='F11')c='fullscreen';else if(e.key==='Escape')c='escape';else if(e.ctrlKey&&!e.shiftKey&&e.key.toLowerCase()==='r')c='reload';else if(e.ctrlKey&&!e.shiftKey&&e.key.toLowerCase()==='w')c='close';
              if(c){if(c!=='escape'){e.preventDefault();e.stopImmediatePropagation()}window.chrome.webview.postMessage('gurbani-desktop-'+c)}},true);");
            if (IsClosing || IsDisposed || instance.IsDisposed) return;
            initialized.TrySetResult(core);
            if (navigate) core.Navigate(lastLocalUri ?? RoleUri());
        }
        catch (Exception error)
        {
            if (!IsClosing)
            {
                initialized.TrySetResult(null);
                loaded.TrySetResult(false);
                ShowError(error is WebView2RuntimeNotFoundException ?
                    "Microsoft Edge WebView2 Runtime is missing. Install the runtime using the link below, then click Retry." : error.Message);
            }
        }
        finally { busy = false; }
    }

    private void ShowError(string text)
    {
        if (IsClosing) return;
        errorLabel.Text = text; errorPanel.Visible = true; errorPanel.BringToFront();
        message.Text = "Not ready · Retry";
    }

    private async Task RecoverAsync()
    {
        if (busy || IsClosing) return;
        if (web?.CoreWebView2 is not null && !errorPanel.Visible)
        {
            try { web.CoreWebView2.Reload(); return; } catch { }
        }
        if (web is not null) { body.Controls.Remove(web); web.Dispose(); web = null; }
        initialized = new(TaskCreationOptions.RunContinuationsAsynchronously);
        loaded = new(TaskCreationOptions.RunContinuationsAsynchronously);
        await InitializeAsync(true);
    }

    private void SwitchView(string target)
    {
        if (IsClosing || !Program.Views.ContainsKey(target) || target == role) return;
        role = target; UpdateTitle(); lastLocalUri = RoleUri();
        if (web?.CoreWebView2 is not null && !errorPanel.Visible)
            web.CoreWebView2.Navigate(lastLocalUri);
        else if (!busy) _ = RecoverAsync();
    }

    internal void SetFullScreen(bool enabled)
    {
        if (fullScreen == enabled || IsClosing) return;
        if (enabled)
        {
            previousState = WindowState;
            previousBounds = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            var screen = Screen.FromControl(this);
            fullScreen = true;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            menu.Visible = status.Visible = false;
            Bounds = screen.Bounds;
        }
        else
        {
            fullScreen = false; fromWebFullScreen = false;
            FormBorderStyle = FormBorderStyle.Sizable;
            WindowState = FormWindowState.Normal;
            Bounds = previousBounds;
            menu.Visible = status.Visible = true;
            if (previousState == FormWindowState.Maximized) WindowState = previousState;
        }
    }

    private bool HandleShortcut(Keys keys)
    {
        if (keys == Keys.F11) { SetFullScreen(!fullScreen); return true; }
        if (keys == Keys.Escape && fullScreen) { SetFullScreen(false); return true; }
        if (keys == (Keys.Control | Keys.W)) { BeginInvoke(new Action(Close)); return true; }
        if (keys == (Keys.Control | Keys.R)) { _ = RecoverAsync(); return true; }
        return false;
    }
    protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
        => HandleShortcut(keyData) || base.ProcessCmdKey(ref msg, keyData);

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        IsClosing = true;
        if (fullScreen) session.SavePlacement(role, previousBounds, previousState == FormWindowState.Maximized);
        else session.SavePlacement(role, WindowState == FormWindowState.Normal ? Bounds : RestoreBounds, WindowState == FormWindowState.Maximized);
        initialized.TrySetResult(null); loaded.TrySetResult(false);
        base.OnFormClosing(e);
    }

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        if (web is not null) { body.Controls.Remove(web); web.Dispose(); web = null; }
        base.OnFormClosed(e);
    }
}
