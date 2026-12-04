package in.gurbanisearch.app;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.widget.Button;
import android.widget.FrameLayout;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.content.ClipData;
import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.graphics.Color;
import android.content.Intent;
import android.net.Uri;

public class MainActivity extends SessionActivity {
    private WebView web;
    private static final int FILE_PICKER_REQUEST=3804;
    private static final int CAMERA_PERMISSION_REQUEST=3805;
    private PermissionRequest pendingMediaPermission;
    private ValueCallback<Uri[]> fileCallback;
    private Updater updater;
    private ApkShare apkShare;
    private CameraRecording cameraRecording;
    private WifiDiscovery wifiDiscovery;
    private WirelessOutput wirelessOutput;
    private NearbyDisplays nearby;
    private String bundledPageUrl;
    private String startPage;
    private static final String VIEW_PREFERENCE = "display_view";
    private static final boolean UNIFIED_DISPLAY = "projection".equals(BuildConfig.ROLE);
    private static final String SITE = "https://gamesplanet13.github.io/gurbanisearch/";
    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        boolean displayControl = this instanceof DisplayControlActivity;
        String launchRole = displayControl ? "controller" : UNIFIED_DISPLAY && "book".equals(getPreferences(MODE_PRIVATE)
                .getString(VIEW_PREFERENCE, BuildConfig.ROLE)) ? "book" : BuildConfig.ROLE;
        startPage = displayControl ? "index.html" : "book".equals(launchRole) ? "book.html" : BuildConfig.START_PAGE;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
            View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        FrameLayout frame = new FrameLayout(this);
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        Button retry = new Button(this);
        retry.setText("Page unavailable. Tap to retry. / ਪੰਨਾ ਨਹੀਂ ਖੁੱਲ੍ਹਿਆ। ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।");
        retry.setVisibility(View.GONE);
        frame.addView(retry, new FrameLayout.LayoutParams(-1, -1));
        retry.setOnClickListener(v -> {
            retry.setVisibility(View.GONE);
            web.setVisibility(View.VISIBLE);
            if (bundledPageUrl != null) openStartPage();
            else if (web.getUrl() != null && web.getUrl().startsWith(SITE)) web.reload();
            else openStartPage();
            web.requestFocus();
        });
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setBuiltInZoomControls(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        android.app.UiModeManager uiMode = getSystemService(android.app.UiModeManager.class);
        boolean tvProjection = ("projection".equals(BuildConfig.ROLE) || "book".equals(BuildConfig.ROLE)) && uiMode != null
                && uiMode.getCurrentModeType() == android.content.res.Configuration.UI_MODE_TYPE_TELEVISION;
        String startUrl = SITE + startPage + "?app=" + BuildConfig.VERSION_CODE
                + (tvProjection && !displayControl ? "&display=tv" : "")
                + (displayControl ? "&localControl=1" : "");
        if ("controller".equals(BuildConfig.ROLE) || "book".equals(BuildConfig.ROLE)
                || "projection".equals(BuildConfig.ROLE) || "camera".equals(BuildConfig.ROLE)) bundledPageUrl = startUrl;
        web.setWebViewClient(new WebViewClient() {
            private void showRetry() {
                web.setVisibility(View.GONE);
                retry.setVisibility(View.VISIBLE);
                retry.requestFocus();
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showRetry();
            }
            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse error) {
                if (request.isForMainFrame() && error.getStatusCode() >= 400) showRetry();
            }
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(
                    WebView view, android.webkit.WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (tvProjection && isTrustedOrigin(uri)
                        && "/gurbanisearch/gurbani-waheguru-wide.js".equals(uri.getPath())) {
                    try {
                        return new android.webkit.WebResourceResponse("application/javascript", "UTF-8",
                                getAssets().open("gurbani-waheguru-wide.js"));
                    } catch (java.io.IOException ignored) { }
                }
                if (bundledPageUrl != null && isTrustedOrigin(uri) && "GET".equals(request.getMethod())) {
                    WebResourceResponse bundled = bundledResource(uri);
                    if (bundled != null) return bundled;
                }
                return super.shouldInterceptRequest(view, request);
            }
            @Override public void onPageFinished(WebView view, String url) {
                if (isNearbyPage()) view.evaluateJavascript("if(window.gbRefreshDisplayDiscovery)window.gbRefreshDisplayDiscovery()", null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, android.webkit.WebResourceRequest request) {
                return routeWebLink(request.getUrl(), request.isForMainFrame());
            }
            @SuppressWarnings("deprecation")
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return routeWebLink(Uri.parse(url), true);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) { fileCallback.onReceiveValue(null); fileCallback = null; }
                fileCallback = callback;
                try {
                    // Respect the web input's accepted MIME types and selection mode.
                    // The controller can also import offline data, not just images.
                    Intent choose = params.createIntent();
                    startActivityForResult(choose, FILE_PICKER_REQUEST);
                    return true;
                } catch (Exception ex) {
                    fileCallback.onReceiveValue(null);
                    fileCallback = null;
                    return true;
                }
            }
            @Override public void onPermissionRequest(PermissionRequest request){
                runOnUiThread(() -> {
                    if(!isTrustedOrigin(request.getOrigin())
                            || web.getUrl() == null || !web.getUrl().startsWith(SITE)
                            || !requestHasVideoOnly(request)){
                        request.deny(); return;
                    }
                    if(Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED){
                        if(pendingMediaPermission != null)pendingMediaPermission.deny();
                        pendingMediaPermission=request;
                        requestPermissions(new String[]{Manifest.permission.CAMERA},CAMERA_PERMISSION_REQUEST);
                    }else request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                });
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                if (pendingMediaPermission == request) pendingMediaPermission = null;
            }
        });
        wifiDiscovery = new WifiDiscovery(this, web, launchRole);
        web.addJavascriptInterface(wifiDiscovery, "GurbaniWifi");
        if (bundledPageUrl != null && !"camera".equals(BuildConfig.ROLE)) {
            nearby = new NearbyDisplays(this, web, launchRole);
            web.addJavascriptInterface(nearby, "GurbaniNearby");
        }
        if ("camera".equals(BuildConfig.ROLE)) {
            cameraRecording = new CameraRecording(this, web);
            web.addJavascriptInterface(cameraRecording, "GurbaniRecording");
        }
        if ("controller".equals(launchRole)) {
            apkShare = new ApkShare(this);
            wirelessOutput = new WirelessOutput();
            web.addJavascriptInterface(wirelessOutput, "GurbaniWireless");
        }
        web.addJavascriptInterface(new DisplayTools(), "GurbaniDisplayTools");
        setContentView(frame);
        updater = new Updater(this);
        web.addJavascriptInterface(new UpdateBridge(), "GurbaniUpdates");
        web.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            Uri uri = Uri.parse(url);
            if (isGurbaniApk(uri)) updater.check(true);
        });
        if (bundledPageUrl == null) web.loadUrl(startUrl);
        else openStartPage();
    }
    // Public Android secondary-display API. Never screen-capture or mirror the controller.
    public final class WirelessOutput implements android.hardware.display.DisplayManager.DisplayListener {
        private final android.hardware.display.DisplayManager manager =
                getSystemService(android.hardware.display.DisplayManager.class);
        private android.app.Presentation presentation;
        private WebView output;
        private boolean pending, ready, closed;
        private android.app.AlertDialog picker;
        WirelessOutput() {
            if (manager != null) manager.registerDisplayListener(this, new android.os.Handler(android.os.Looper.getMainLooper()));
        }
        private void event(String state, String detail) {
            if (!closed && isNearbyPage()) web.evaluateJavascript("window.gbWirelessState&&window.gbWirelessState("
                    + org.json.JSONObject.quote(state) + "," + org.json.JSONObject.quote(detail) + ")", null);
        }
        @android.webkit.JavascriptInterface public void connect() {
            runOnUiThread(() -> { if (isNearbyPage() && !closed) choose(true); });
        }
        @android.webkit.JavascriptInterface public void disconnect() {
            runOnUiThread(() -> { if (isNearbyPage()) { pending=false; stop(); } });
        }
        @android.webkit.JavascriptInterface public void send(String json) {
            runOnUiThread(() -> {
                if (!isNearbyPage() || !ready || output == null || json == null) return;
                output.evaluateJavascript("window.gbWirelessReceive&&window.gbWirelessReceive(JSON.parse("
                        + org.json.JSONObject.quote(json) + "))", null);
            });
        }
        void resume() { if (pending && isNearbyPage()) choose(false); }
        private void choose(boolean openSettings) {
            if (closed || manager == null) { event("error","Android display service unavailable."); return; }
            if (presentation != null && presentation.isShowing()) {
                if (ready) event("ready",presentation.getDisplay().getName());
                return;
            }
            if (picker != null && picker.isShowing()) return;
            android.view.Display[] displays=manager.getDisplays(android.hardware.display.DisplayManager.DISPLAY_CATEGORY_PRESENTATION);
            if (displays.length == 0) {
                pending=true;
                event("waiting","Connect using Cast / Smart View / Wireless DeX, then return. A separate Android display is required.");
                if (openSettings) {
                    try { startActivity(new Intent(android.provider.Settings.ACTION_CAST_SETTINGS)); }
                    catch (android.content.ActivityNotFoundException ex) {
                        event("waiting","Open Quick Settings, choose Smart View or Wireless DeX, then return here.");
                    }
                }
                return;
            }
            pending=false;
            if (displays.length == 1) { show(displays[0]); return; }
            String[] names=new String[displays.length];
            for(int n=0;n<displays.length;n++) names[n]=displays[n].getName();
            picker=new android.app.AlertDialog.Builder(MainActivity.this).setTitle("Select wireless display")
                    .setItems(names,(dialog,which)->show(displays[which]))
                    .setNegativeButton("Cancel",(dialog,which)->event("offline","Display selection cancelled.")).create();
            picker.show();
        }
        private void show(android.view.Display display) {
            stop();
            final android.app.Presentation next=new android.app.Presentation(MainActivity.this,display);
            final WebView screen=new WebView(next.getContext());
            presentation=next; output=screen;
            screen.setBackgroundColor(Color.BLACK);
            WebSettings s=screen.getSettings();
            s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false);
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            s.setMediaPlaybackRequiresUserGesture(false);
            screen.addJavascriptInterface(new Object() {
                @android.webkit.JavascriptInterface public void ready() {
                    runOnUiThread(()->{if(output==screen && !closed){ready=true;event("ready",display.getName());}});
                }
                @android.webkit.JavascriptInterface public void send(String json) {
                    runOnUiThread(()->{
                        if(output!=screen||!ready||closed||!isNearbyPage()||json==null)return;
                        web.evaluateJavascript("window.gbWirelessMessage&&window.gbWirelessMessage(JSON.parse("
                                +org.json.JSONObject.quote(json)+"))",null);
                    });
                }
            },"GurbaniWirelessReceiver");
            screen.setWebViewClient(new WebViewClient(){
                @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return r.isForMainFrame();}
                @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                    if(isTrustedOrigin(r.getUrl()) && "GET".equals(r.getMethod())){
                        WebResourceResponse asset=bundledResource(r.getUrl());
                        if(asset!=null)return asset;
                    }
                    return super.shouldInterceptRequest(v,r);
                }
                @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){
                    if(r.isForMainFrame()&&output==screen){stop();event("error","Could not load the wireless display view.");}
                }
            });
            next.setContentView(screen);
            next.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            next.getWindow().getDecorView().setSystemUiVisibility(5894);
            next.setOnDismissListener(d->{if(presentation==next)stop();});
            try {
                next.show();
                screen.loadUrl(SITE+"projection.html?display=tv&wireless=1&app="+BuildConfig.VERSION_CODE);
                event("loading","Opening the separate display…");
                new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(()->{
                    if(output==screen&&!ready){stop();event("error","Display view did not initialise.");}
                },20000);
            } catch (RuntimeException ex) { stop();event("error","The system did not allow a separate display."); }
        }
        private void stop() {
            ready=false;
            android.app.Presentation previous=presentation; presentation=null;
            WebView old=output;output=null;
            if(previous!=null&&previous.isShowing())previous.dismiss();
            if(old!=null){old.removeJavascriptInterface("GurbaniWirelessReceiver");old.stopLoading();old.destroy();}
            if(previous!=null)event("offline","Wireless display closed.");
        }
        @Override public void onDisplayAdded(int id){if(pending&&isNearbyPage())choose(false);}
        @Override public void onDisplayChanged(int id){}
        @Override public void onDisplayRemoved(int id){if(presentation!=null&&presentation.getDisplay().getDisplayId()==id)stop();}
        void close(){closed=true;pending=false;if(picker!=null)picker.dismiss();stop();if(manager!=null)manager.unregisterDisplayListener(this);}
    }

    private void openStartPage() {
        if (bundledPageUrl == null) {
            web.loadUrl(SITE + startPage + "?app=" + BuildConfig.VERSION_CODE);
            return;
        }
        try (java.io.InputStream stream = getAssets().open("web/" + startPage);
                java.io.ByteArrayOutputStream bytes = new java.io.ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int count;
            while ((count = stream.read(buffer)) != -1) bytes.write(buffer, 0, count);
            web.loadDataWithBaseURL(bundledPageUrl, bytes.toString("UTF-8"), "text/html", "UTF-8", bundledPageUrl);
        } catch (java.io.IOException e) {
            android.util.Log.w("Gurbani", "Bundled page unavailable", e);
            web.loadUrl(bundledPageUrl);
        }
    }

    boolean isNearbyPage() {
        String current = web == null ? null : web.getUrl();
        if (bundledPageUrl == null || current == null) return false;
        Uri uri = Uri.parse(current);
        return isTrustedOrigin(uri) && ("/gurbanisearch/" + startPage).equals(uri.getPath());
    }

    private WebResourceResponse bundledResource(Uri uri) {
        String path = uri.getPath();
        String prefix = "/gurbanisearch/";
        if (path == null || !path.startsWith(prefix)) return null;
        String asset = path.substring(prefix.length());
        if (asset.isEmpty() || asset.contains("..") || asset.contains("\\")) return null;
        String mime = android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(
                android.webkit.MimeTypeMap.getFileExtensionFromUrl(uri.toString().split("\\?", 2)[0]));
        if (asset.endsWith(".js")) mime = "application/javascript";
        if (asset.endsWith(".json")) mime = "application/json";
        if (asset.endsWith(".json.gz")) mime = "application/gzip";
        if (mime == null) return null;
        try {
            return new WebResourceResponse(mime, mime.startsWith("image/") ? null : "UTF-8",
                    getAssets().open("web/" + asset));
        } catch (java.io.IOException ignored) {
            return null;
        }
    }

    private boolean routeWebLink(Uri uri, boolean mainFrame) {
        if (isGurbaniApk(uri)) {
            if (mainFrame && updater != null) updater.check(true);
            return true;
        }
        if (isTrustedOrigin(uri) && uri.getPath() != null && uri.getPath().startsWith("/gurbanisearch/")) return false;
        if (mainFrame) {
            try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
            catch (android.content.ActivityNotFoundException ignored) { }
        }
        return true;
    }
    private static boolean isGurbaniApk(Uri uri) {
        String path = uri.getPath();
        return isTrustedOrigin(uri) && path != null && path.startsWith("/gurbanisearch/apk/")
                && path.endsWith(".apk");
    }
    public final class DisplayTools {
        @android.webkit.JavascriptInterface public void openController() {
            runOnUiThread(() -> {
                if (!isNearbyPage() || !("book.html".equals(startPage) || "projection.html".equals(startPage))) return;
                startActivity(new Intent(MainActivity.this, DisplayControlActivity.class));
            });
        }

        @android.webkit.JavascriptInterface public void sendApk(String url) {
            if (url == null) return;
            Uri uri = Uri.parse(url);
            String path = uri.getPath();
            if (!isTrustedOrigin(uri) || path == null
                    || !path.matches("/gurbanisearch/apk/Gurbani_(controller|projection|book|camera|searcher|sangat)_[0-9]+[.]apk")) return;
            runOnUiThread(() -> {
                if (apkShare != null && isNearbyPage()) apkShare.download(uri);
            });
        }

        @android.webkit.JavascriptInterface public void closeController() {
            runOnUiThread(() -> {
                if (MainActivity.this instanceof DisplayControlActivity && isNearbyPage()) finish();
            });
        }
    }

    public final class UpdateBridge {
        @android.webkit.JavascriptInterface public void check() {
            runOnUiThread(() -> {
                if (updater != null && web.getUrl() != null && web.getUrl().startsWith(SITE)) {
                    updater.check(true);
                }
            });
        }
    }
    private static boolean isTrustedOrigin(Uri origin) {
        return "https".equals(origin.getScheme()) && "gamesplanet13.github.io".equals(origin.getHost())
                && (origin.getPort() == -1 || origin.getPort() == 443);
    }
    private static boolean requestHasVideoOnly(PermissionRequest request){
        boolean video=false;
        for(String resource:request.getResources()){
            if(PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource))video=true;
            else return false;
        }
        return video;
    }
    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results){
        super.onRequestPermissionsResult(requestCode,permissions,results);
        if (requestCode == NearbyDisplays.PERMISSION_REQUEST && nearby != null) {
            nearby.permissionsChanged();
            return;
        }
        if(requestCode != CAMERA_PERMISSION_REQUEST)return;
        PermissionRequest pending=pendingMediaPermission;
        pendingMediaPermission=null;
        if(pending!=null){
            if(results.length>0 && results[0]==PackageManager.PERMISSION_GRANTED
                    && web.getUrl()!=null && web.getUrl().startsWith(SITE) && isTrustedOrigin(pending.getOrigin()))
                pending.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            else pending.deny();
        }
    }
    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == CameraRecording.SAVE_REQUEST && cameraRecording != null) {
            cameraRecording.result(resultCode, data);
            return;
        }
        if (requestCode != FILE_PICKER_REQUEST) return;
        if (fileCallback == null) return;
        Uri[] result = null;
        if (resultCode == Activity.RESULT_OK && data != null) {
            ClipData clip = data.getClipData();
            if (clip != null && clip.getItemCount() > 0) {
                int count = Math.min(clip.getItemCount(), 20);
                result = new Uri[count];
                for (int i=0; i<count; i++) result[i]=clip.getItemAt(i).getUri();
            } else if (data.getData() != null) {
                result = new Uri[]{data.getData()};
            }
        }
        fileCallback.onReceiveValue(result);
        fileCallback = null;
    }
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if(focused) getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
            View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }
    @Override protected void onResume() {
        super.onResume();
        if (updater != null) updater.resume();
        if (apkShare != null) apkShare.resume();
        if (wirelessOutput != null) wirelessOutput.resume();
        if(web!=null)web.evaluateJavascript("if(window.gbConnectionResume)window.gbConnectionResume();if(window.gbRefreshDisplayDiscovery)window.gbRefreshDisplayDiscovery()",null);
    }
    @Override protected void onPause() {
        if (updater != null) updater.pause();
        if (apkShare != null) apkShare.pause();
        super.onPause();
    }
    @Override protected void onDestroy() {
        if(pendingMediaPermission != null){pendingMediaPermission.deny();pendingMediaPermission=null;}
        if(fileCallback != null) { fileCallback.onReceiveValue(null); fileCallback = null; }
        if(wirelessOutput!=null) wirelessOutput.close();
        if(updater!=null) updater.close();
        if(wifiDiscovery!=null) wifiDiscovery.close();
        if(nearby!=null) nearby.close();
        if(cameraRecording!=null) cameraRecording.close();
        if(web!=null) {
            web.removeJavascriptInterface("GurbaniWireless");
            web.removeJavascriptInterface("GurbaniWifi");
            web.removeJavascriptInterface("GurbaniNearby");
            web.removeJavascriptInterface("GurbaniUpdates");
            web.removeJavascriptInterface("GurbaniRecording");
            web.removeJavascriptInterface("GurbaniDisplayTools");
        }
        if(web!=null){web.loadUrl("about:blank");web.destroy();}
        super.onDestroy();
    }
}
