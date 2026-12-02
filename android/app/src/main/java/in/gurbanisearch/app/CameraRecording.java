package in.gurbanisearch.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;

public final class CameraRecording {
    static final int SAVE_REQUEST = 3806;
    private static final long MAX_BYTES = 1024L * 1024 * 1024;
    private final Activity activity;
    private final WebView web;
    private File file;
    private OutputStream stream;
    private long expected, written;
    private boolean mp4, picking, closed;

    CameraRecording(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
    }

    @JavascriptInterface public synchronized boolean begin(boolean mp4, long size) {
        if (closed || picking || size <= 0 || size > MAX_BYTES) return false;
        discard();
        try {
            file = File.createTempFile("gurbani-video-", ".tmp", activity.getCacheDir());
            stream = new BufferedOutputStream(new FileOutputStream(file));
            this.mp4 = mp4;
            expected = size;
            written = 0;
            return true;
        } catch (IOException e) {
            discard();
            return false;
        }
    }

    @JavascriptInterface public synchronized boolean append(String chunk) {
        if (stream == null || chunk == null || chunk.length() > 262144) return false;
        try {
            byte[] bytes = Base64.decode(chunk, Base64.NO_WRAP);
            if (written + bytes.length > expected) return false;
            stream.write(bytes);
            written += bytes.length;
            return true;
        } catch (IOException | IllegalArgumentException e) {
            discard();
            return false;
        }
    }

    @JavascriptInterface public synchronized boolean finish() {
        if (stream == null || written != expected || closed) return false;
        try { stream.close(); }
        catch (IOException e) { discard(); return false; }
        stream = null;
        picking = true;
        activity.runOnUiThread(() -> {
            String url = web.getUrl();
            Uri page = url == null ? Uri.EMPTY : Uri.parse(url);
            if (!"https".equals(page.getScheme()) || !"gamesplanet13.github.io".equals(page.getHost())
                    || !"/gurbanisearch/camera.html".equals(page.getPath())) {
                result(Activity.RESULT_CANCELED, null);
                return;
            }
            try {
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                save.addCategory(Intent.CATEGORY_OPENABLE);
                save.setType(mp4 ? "video/mp4" : "video/webm");
                String timestamp = new SimpleDateFormat("yyyy-MM-dd-HHmmss", Locale.ROOT).format(new Date());
                save.putExtra(Intent.EXTRA_TITLE, "HarjasTV-Camera-" + timestamp + (mp4 ? ".mp4" : ".webm"));
                activity.startActivityForResult(save, SAVE_REQUEST);
            } catch (RuntimeException e) {
                result(Activity.RESULT_CANCELED, null);
            }
        });
        return true;
    }

    @JavascriptInterface public synchronized void cancel() { if (!picking) discard(); }

    synchronized void result(int resultCode, Intent data) {
        if (!picking) return;
        picking = false;
        File pending = file;
        file = null;
        Uri destination = resultCode == Activity.RESULT_OK && data != null ? data.getData() : null;
        if (pending == null) return;
        if (destination == null) {
            pending.delete();
            notifyWeb("Recording save cancelled");
            return;
        }
        new Thread(() -> {
            String message = "Recording saved on the camera phone";
            try (BufferedInputStream in = new BufferedInputStream(new FileInputStream(pending));
                 OutputStream out = activity.getContentResolver().openOutputStream(destination, "wt")) {
                if (out == null) throw new IOException("No output stream");
                byte[] buffer = new byte[64 * 1024];
                int count;
                while ((count = in.read(buffer)) != -1) out.write(buffer, 0, count);
            } catch (IOException | RuntimeException e) {
                message = "Recording could not be saved";
            } finally {
                pending.delete();
            }
            notifyWeb(message);
        }, "Gurbani camera recording").start();
    }

    private void notifyWeb(String message) {
        activity.runOnUiThread(() -> {
            synchronized (this) { if (closed) return; }
            web.evaluateJavascript("if(window.gbCameraRecordingSaved)window.gbCameraRecordingSaved(" + JSONObject.quote(message) + ")", null);
        });
    }

    synchronized void close() {
        closed = true;
        picking = false;
        discard();
    }

    private void discard() {
        if (stream != null) try { stream.close(); } catch (IOException ignored) { }
        stream = null;
        if (file != null) file.delete();
        file = null;
    }
}
