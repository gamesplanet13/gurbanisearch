# Gurbani Search for Windows

Install **Gurbani-Setup-x64.exe** (per-user, Start menu and optional desktop shortcut), or extract the complete portable ZIP and run **Gurbani.exe**. Keep the web folder alongside the executable. The offline corpus is bundled; the first use of remote pairing still needs a network.

- One desktop session per logged-in Windows user. Launch a shortcut again to activate that view; no duplicate executable processes are started by the menu.
- **View** changes the current window. **Window → Open separate view** keeps Controller running and opens a separate Projection, Granth, OBS, Sangat, Camera or Searcher window, or activates the existing one. Drag it to a second screen.
- Native minimize/maximize/restore and Close controls; main window close or File → Exit closes all views. Closing a secondary view leaves the main window running.
- **F11** fullscreen, **Esc** restore; **Ctrl+R** reload, **Ctrl+W** close window.
- Window sizes and positions are remembered. Displays disconnected since the previous session are detected and off-screen geometry is ignored.
- WebView2 runtime is required. If absent, the app gives a retry and the official runtime download link.
- The installer is not Authenticode-signed. A Windows reputation prompt is possible.

The Windows build runs a native smoke test against the packaged offline app: launch Controller, open/activate Projection without duplicate windows, toggle fullscreen, close Projection, open Granth, close the main window and check that all windows closed.
