package in.gurbanisearch.app;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.ClipData;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;

final class ApkShare {
    private final Activity activity;
    private final DownloadManager downloads;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private static final String MIME_TYPE = "application/vnd.android.package-archive";
    private long pending = -1;
    private boolean active;
    private final Runnable check = this::poll;

    ApkShare(Activity activity) {
        this.activity = activity;
        downloads = activity.getSystemService(DownloadManager.class);
    }

    void download(Uri uri) {
        if (downloads == null) return;
        if (pending >= 0) {
            notice("An APK is already being prepared for sharing.");
            return;
        }
        try {
            String filename = uri.getLastPathSegment();
            DownloadManager.Request request = new DownloadManager.Request(uri)
                    .setMimeType(MIME_TYPE).setTitle(filename)
                    .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
                    .setDestinationInExternalFilesDir(activity, Environment.DIRECTORY_DOWNLOADS,
                            System.currentTimeMillis() + "-" + filename);
            pending = downloads.enqueue(request);
            notice("Preparing the APK. Keep Control open to choose a receiving device.");
            poll();
        } catch (RuntimeException error) {
            pending = -1;
            notice("Could not prepare the APK. Try sharing the download link.");
        }
    }

    void resume() { active = true; poll(); }
    void pause() { active = false; handler.removeCallbacks(check); }

    private void poll() {
        handler.removeCallbacks(check);
        if (!active || pending < 0 || downloads == null) return;
        try (Cursor cursor = downloads.query(new DownloadManager.Query().setFilterById(pending))) {
            if (cursor == null || !cursor.moveToFirst()) {
                pending = -1;
                return;
            }
            int status = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
            if (status == DownloadManager.STATUS_SUCCESSFUL) {
                Uri file = downloads.getUriForDownloadedFile(pending);
                pending = -1;
                if (file == null) { notice("The APK could not be shared."); return; }
                Intent share = new Intent(Intent.ACTION_SEND).setType(MIME_TYPE)
                        .putExtra(Intent.EXTRA_STREAM, file)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                share.setClipData(ClipData.newRawUri("Gurbani APK", file));
                activity.startActivity(Intent.createChooser(share, "Send Gurbani APK to TV"));
                return;
            }
            if (status == DownloadManager.STATUS_FAILED) {
                pending = -1;
                notice("APK download failed. Try again when internet is available.");
                return;
            }
            handler.postDelayed(check, 1200);
        } catch (RuntimeException error) {
            pending = -1;
            notice("No app could share the APK. Copy the download link instead.");
        }
    }

    private void notice(String text) {
        Toast.makeText(activity, text, Toast.LENGTH_SHORT).show();
    }
}
