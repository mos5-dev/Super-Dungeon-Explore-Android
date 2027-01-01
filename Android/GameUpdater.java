package local.dungeon.explore;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.webkit.WebView;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/** Verify a release privately, then let the user open it from the phone's Downloads app. */
public final class GameUpdater {
    static final int SAVE_APK = 1729;
    private static final String LINK = "https://appassets.androidplatform.net/game/update/";
    private static final String APK_TYPE = "application/vnd.android.package-archive";
    private final Activity activity;
    private final WebView web;
    private final PackageManager packages;
    private final File cache;
    private final ContentResolver resolver;
    private final SharedPreferences saved;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private Future<?> job;
    private UpdateRelease offer;
    private int attempt;
    private long checkedAt;
    private boolean started, foreground, checking, manual, downloading, saving, choosing;

    GameUpdater(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        packages = activity.getPackageManager();
        cache = new File(activity.getCacheDir(), "apk-updates");
        resolver = activity.getContentResolver();
        saved = activity.getSharedPreferences("downloaded-release", Activity.MODE_PRIVATE);
    }

    void start() {
        if (started) return;
        started = true;
        show("idle");
        check(false);
    }

    void pause() { foreground = false; }

    void resume() {
        foreground = true;
        if (started && !saving && !choosing && !downloading && !checking
                && SystemClock.elapsedRealtime() - checkedAt > 15 * 60 * 1000L) {
            check(false);
        }
    }

    void close() {
        started = false;
        attempt++;
        worker.shutdownNow();
    }

    // GameActivity only dispatches a top-level link tapped on the local game page.
    void onLink(String url) {
        if (!started || !foreground || saving || choosing || !url.startsWith(LINK)) return;
        switch (url.substring(LINK.length())) {
            case "check":
                if (!downloading) check(true);
                break;
            case "cancel":
                cancelDownload();
                break;
            case "download":
                if (!checking && !downloading && offer != null) download();
                break;
            case "save":
                if (!checking && !downloading && offer != null) save(null);
                break;
            case "downloads":
                if (!checking && !downloading && offer != null) openDownloads();
                break;
        }
    }

    boolean cancelDownload() {
        if (!downloading) return false;
        attempt++;
        job.cancel(true);
        downloading = false;
        show("cancelled");
        return true;
    }

    private void show(String state) { show(state, 0); }

    private void show(String state, long done) {
        if (!started) return;
        // Only local state names, validated decimal version parts and integer counts cross into JS.
        String version = offer == null ? "" : offer.version;
        long bytes = offer == null ? 0 : offer.bytes;
        web.evaluateJavascript("window.dungeonUpdates.receive('" + state + "','" + version +
                "'," + bytes + "," + done + ")", null);
    }

    private void post(int id, Runnable action) {
        activity.runOnUiThread(() -> {
            if (started && id == attempt) action.run();
        });
    }

    private File cached(UpdateRelease update) {
        return new File(cache, update.sha256 + ".apk");
    }

    // Only remember the last verified file we wrote. Never scan the user's Downloads directory.
    private boolean alreadySaved(UpdateRelease update) {
        String location = saved.getString(update.sha256, null);
        if (location == null) return false;
        try (InputStream in = resolver.openInputStream(Uri.parse(location))) {
            if (in == null) return false;
            update.verify(in);
            return true;
        } catch (IOException | RuntimeException missingOrChanged) {
            return false;
        }
    }

    private void check(boolean explicit) {
        if (explicit) {
            manual = true;
            show("checking");
        }
        if (checking) return;
        checkedAt = SystemClock.elapsedRealtime();
        checking = true;
        final int id = ++attempt;
        job = worker.submit(() -> {
            try {
                PackageInfo installed = packages.getPackageInfo(activity.getPackageName(), 0);
                UpdateRelease next = UpdateRelease.latest(installed.versionName);
                File keep = next == null ? null : cached(next);
                File[] previous = cache.listFiles();
                if (previous != null) {
                    for (File file : previous) if (!file.equals(keep)) file.delete();
                }
                boolean ready = next != null && alreadySaved(next);
                boolean cached = keep != null && keep.length() == next.bytes;
                post(id, () -> {
                    checking = false;
                    offer = next;
                    show(next == null ? (manual ? "current" : "idle") :
                            ready ? "ready" : cached ? "cached" : "available");
                    manual = false;
                });
            } catch (Exception unavailable) {
                post(id, () -> {
                    checking = false;
                    if (manual) show("offline");
                    manual = false;
                });
            }
        });
    }

    private void download() {
        final UpdateRelease update = offer;
        final File file = cached(update);
        final int id = ++attempt;
        downloading = true;
        show("downloading");
        job = worker.submit(() -> {
            try {
                if ((!cache.isDirectory() && !cache.mkdirs()) || cache.getUsableSpace() < update.bytes) {
                    post(id, () -> { downloading = false; show("space"); });
                    return;
                }
                update.download(file, done -> post(id, () -> show("downloading", done)));
                post(id, () -> {
                    downloading = false;
                    if (foreground) save(null);
                    else show("cached");
                });
            } catch (IOException | RuntimeException failure) {
                post(id, () -> { downloading = false; show("retry"); });
            }
        });
    }

    @SuppressWarnings("deprecation")
    private boolean matchesGame(File file, UpdateRelease update) throws PackageManager.NameNotFoundException {
        PackageInfo installed = packages.getPackageInfo(activity.getPackageName(), PackageManager.GET_SIGNATURES);
        PackageInfo candidate = packages.getPackageArchiveInfo(file.getAbsolutePath(), PackageManager.GET_SIGNATURES);
        return candidate != null && activity.getPackageName().equals(candidate.packageName)
                && update.version.equals(candidate.versionName)
                && UpdateRelease.newer(update.version, installed.versionName)
                && (Build.VERSION.SDK_INT >= 28 ? candidate.getLongVersionCode() > installed.getLongVersionCode()
                        : candidate.versionCode > installed.versionCode)
                && installed.signatures != null && installed.signatures.length > 0
                && Arrays.equals(installed.signatures, candidate.signatures);
    }

    private String filename(UpdateRelease release) {
        return "Dungeon-Explore-v" + release.version + ".apk";
    }

    // Android 8–9 and phones without a writable Downloads collection use the system Save dialog.
    private void chooseDestination() {
        if (!foreground) { show("cached"); return; }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(APK_TYPE)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .putExtra(Intent.EXTRA_LOCAL_ONLY, true)
                .putExtra(Intent.EXTRA_TITLE, filename(offer));
        choosing = true;
        try { activity.startActivityForResult(intent, SAVE_APK); }
        catch (RuntimeException unavailable) { choosing = false; show("saveFailed"); }
    }

    void saveResult(Uri uri) {
        if (!started || !choosing || offer == null) return;
        choosing = false;
        if (uri == null || !"content".equals(uri.getScheme())) { show("cached"); return; }
        save(uri);
    }

    private void save(Uri destination) {
        final UpdateRelease update = offer;
        final File file = cached(update);
        if (file.length() != update.bytes) { show("retry"); return; }
        final int id = ++attempt;
        saving = true;
        show("verifying");
        job = worker.submit(() -> {
            try {
                update.verifyCached(file);
                if (!matchesGame(file, update)) throw new IOException("Wrong game, version or signer");
            } catch (Exception invalid) {
                if (!Thread.currentThread().isInterrupted()) file.delete();
                post(id, () -> { saving = false; show("invalid"); });
                return;
            }
            if (destination == null && Build.VERSION.SDK_INT < 29) {
                post(id, () -> { saving = false; chooseDestination(); });
                return;
            }
            try {
                if (destination == null) {
                    if (!alreadySaved(update)) publish(update, file);
                } else {
                    copyVerified(update, file, destination);
                }
                file.delete();
                post(id, () -> { saving = false; show(destination == null ? "ready" : "saved"); });
            } catch (IOException | RuntimeException failure) {
                boolean space = file.getUsableSpace() < update.bytes;
                post(id, () -> {
                    saving = false;
                    if (space) show("storage");
                    else if (destination == null) chooseDestination();
                    else show("saveFailed");
                });
            }
        });
    }

    private void copyVerified(UpdateRelease update, File file, Uri uri) throws IOException {
        try (OutputStream out = resolver.openOutputStream(uri, "w")) {
            if (out == null) throw new IOException("Cannot open destination");
            update.copyVerified(file, out);
        }
        try (InputStream in = resolver.openInputStream(uri)) {
            if (in == null) throw new IOException("Cannot check saved copy");
            update.verify(in);
        }
    }

    // Android 10+. IS_PENDING hides the APK from file managers until every byte is checked.
    private void publish(UpdateRelease update, File file) throws IOException {
        ContentValues row = new ContentValues();
        row.put(MediaStore.MediaColumns.DISPLAY_NAME, filename(update));
        row.put(MediaStore.MediaColumns.MIME_TYPE, APK_TYPE);
        row.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
        row.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, row);
        if (uri == null) throw new IOException("Cannot create download");
        boolean complete = false;
        try {
            copyVerified(update, file, uri);
            row.clear();
            row.put(MediaStore.MediaColumns.IS_PENDING, 0);
            if (resolver.update(uri, row, null, null) != 1) throw new IOException("Cannot finish download");
            complete = true;
            saved.edit().clear().putString(update.sha256, uri.toString()).apply();
        } finally {
            if (!complete) resolver.delete(uri, null, null);
        }
    }

    private void openDownloads() {
        try { activity.startActivity(new Intent(DownloadManager.ACTION_VIEW_DOWNLOADS)); }
        catch (RuntimeException unavailable) { show("manual"); }
    }
}
