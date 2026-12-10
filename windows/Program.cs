using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal static class Program
{
    private const string Host = "gurbani.app.local";

    private static readonly Dictionary<string, (string Page, string Title)> Views = new()
    {
        ["controller"] = ("index.html", "Gurbani Controller"),
        ["searcher"] = ("searcher.html", "Gurbani Searcher"),
        ["book"] = ("book.html", "Granth View"),
        ["projection"] = ("projection.html", "Projection View"),
        ["camera"] = ("camera.html", "Gurbani Camera"),
        ["sangat"] = ("sangat.html", "Sangat View")
    };

    [STAThread]
    private static void Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        var initial = args.FirstOrDefault() ?? "controller";
        if (!Views.ContainsKey(initial)) initial = "controller";

        using var window = new Form { Text = Views[initial].Title, Width = 1160, Height = 780 };
        using var web = new WebView2 { Dock = DockStyle.Fill };
        using var menu = new MenuStrip();
        foreach (var (role, view) in Views)
        {
            menu.Items.Add(view.Title, null, (_, _) =>
            {
                if (web.CoreWebView2 is null) return;
                System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(
                    Environment.ProcessPath!, role) { UseShellExecute = true });
            });
        }
        window.Controls.Add(web);
        window.Controls.Add(menu);
        window.MainMenuStrip = menu;
        window.Shown += async (_, _) =>
        {
            try
            {
                var assets = Path.Combine(AppContext.BaseDirectory, "web");
                if (!File.Exists(Path.Combine(assets, "data", "bundled-gurbani", "index.json")))
                    throw new FileNotFoundException("The bundled Gurbani database is missing.");
                var profile = Path.Combine(Environment.GetFolderPath(
                    Environment.SpecialFolder.LocalApplicationData), "Gurbani", "DesktopWebView");
                var environment = await CoreWebView2Environment.CreateAsync(userDataFolder: profile);
                await web.EnsureCoreWebView2Async(environment);
                var core = web.CoreWebView2;
                core.SetVirtualHostNameToFolderMapping(Host, assets, CoreWebView2HostResourceAccessKind.DenyCors);
                core.NavigationStarting += (_, navigation) =>
                {
                    if (!Uri.TryCreate(navigation.Uri, UriKind.Absolute, out var destination) ||
                        destination.Scheme != "https" || destination.Host != Host)
                        navigation.Cancel = true;
                };
                core.NewWindowRequested += (_, navigation) =>
                {
                    navigation.Handled = true;
                    if (Uri.TryCreate(navigation.Uri, UriKind.Absolute, out var destination) &&
                        destination.Scheme == "https" && destination.Host != Host)
                        System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(
                            navigation.Uri) { UseShellExecute = true });
                };
                core.Navigate($"https://{Host}/{Views[initial].Page}");
            }
            catch (Exception error)
            {
                MessageBox.Show(window, error.Message, "Gurbani", MessageBoxButtons.OK, MessageBoxIcon.Error);
                window.Close();
            }
        };
        Application.Run(window);
    }
}
