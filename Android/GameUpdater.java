package local.dungeon.explore;

import android.app.Activity;
import android.app.DownloadManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.webkit.WebView;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.util.Arrays;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/** Only an explicit title-screen request can start a verified self-update. */
public final class GameUpdater {
    static final int SAVE_APK = 1729;
    private static final String LINK = "https://appassets.androidplatform.net/game/update/";
    private static final String APK_TYPE = "application/vnd.android.package-archive";
    private static final String EXPORT_NAME = "Dungeon-Explore-Update.apk";
    private static final String CACHE_DIR = "apk-updates";
    private static final int DOCUMENT_ACCESS = Intent.FLAG_GRANT_READ_URI_PERMISSION
            | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private static final String RESULT = "local.dungeon.explore.UPDATE_RESULT";
    private static WeakReference<GameUpdater> current = new WeakReference<>(null);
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
    private boolean installing, settings;
    private int sessionId = -1;
    private Intent pendingConfirmation;
    private final Runnable checkSession = this::checkSession;

    GameUpdater(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        packages = activity.getPackageManager();
        cache = new File(activity.getCacheDir(), CACHE_DIR);
        resolver = activity.getContentResolver();
        saved = activity.getSharedPreferences("downloaded-release", Activity.MODE_PRIVATE);
        current = new WeakReference<>(this);
    }

    void start() {
        if (started) return;
        started = true;
        show("idle");
        check(false);
    }

    void pause() {
        foreground = false;
        web.removeCallbacks(checkSession);
    }

    void resume() {
        foreground = true;
        if (settings) {
            settings = false;
            if (allowed()) prepare(true, null);
            else show("permission");
        } else if (pendingConfirmation != null) {
            confirm();
        } else if (sessionId >= 0) {
            watchResult();
        } else if (started && !busy() && !downloading && !checking
                && SystemClock.elapsedRealtime() - checkedAt > 15 * 60 * 1000L) {
            check(false);
        }
    }

    void close() {
        pause();
        started = false;
        attempt++;
        if (current.get() == this) current.clear();
        if (pendingConfirmation != null) abandon(sessionId);
        worker.shutdownNow();
    }

    private boolean busy() { return saving || choosing || installing || settings; }

    // GameActivity only dispatches a top-level link tapped on the local game page.
    void onLink(String url) {
        if (!started || !foreground || busy() || !url.startsWith(LINK)) return;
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
            case "install":
                if (!checking && !downloading && offer != null) prepare(true, null);
                break;
            case "save":
                if (!checking && !downloading && offer != null) prepare(false, null);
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
        // Never put a provider-supplied name into JS. Pass only the numeric
        // suffix Android adds when a different file already uses our name.
        int suffix = 0;
        if ("ready".equals(state)) {
            String name = saved.getString("name", "");
            if (name.matches("Dungeon-Explore-Update \\([1-9][0-9]{0,5}\\)\\.apk")) {
                suffix = Integer.parseInt(name.substring(name.indexOf('(') + 1, name.indexOf(')')));
            } else if (!EXPORT_NAME.equals(name)) {
                state = "saved";
            }
        }
        String version = offer == null ? "" : offer.version;
        long bytes = offer == null ? 0 : offer.bytes;
        web.evaluateJavascript("window.dungeonUpdates.receive('" + state + "','" + version +
                "'," + bytes + "," + done + "," + suffix + ")", null);
    }

    private void post(int id, Runnable action) {
        activity.runOnUiThread(() -> {
            if (started && id == attempt) action.run();
        });
    }

    private File cached(UpdateRelease update) {
        return new File(cache, update.sha256 + ".apk");
    }

    // Only remember the exact URI we wrote. Never scan the user's Downloads directory.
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
                // Clear a completed update even if the replacement broadcast was missed
                // and the phone is now offline. Keep newer, uninstalled downloads.
                UpdateRelease.pruneCache(cache, null, installed.lastUpdateTime);
                UpdateRelease next = UpdateRelease.latest(installed.versionName);
                File keep = next == null ? null : cached(next);
                UpdateRelease.pruneCache(cache, keep, Long.MAX_VALUE);
                boolean ready = next != null && alreadySaved(next);
                boolean document = saved.getBoolean("document", false);
                boolean cached = keep != null && keep.length() == next.bytes;
                post(id, () -> {
                    checking = false;
                    offer = next;
                    show(next == null ? (manual ? "current" : "idle") :
                            ready ? (document ? "saved" : "ready") : cached ? "cached" : "available");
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
                    if (foreground) prepare(true, null);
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

    // Android 8–9 and phones without a writable Downloads collection use the system Save dialog.
    private void chooseDestination() {
        if (!foreground) { show("cached"); return; }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(APK_TYPE)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .putExtra(Intent.EXTRA_LOCAL_ONLY, true)
                .putExtra(Intent.EXTRA_TITLE, EXPORT_NAME);
        choosing = true;
        try { activity.startActivityForResult(intent, SAVE_APK); }
        catch (RuntimeException unavailable) { choosing = false; show("saveFailed"); }
    }

    void saveResult(Uri uri) {
        if (!started || !choosing || offer == null) return;
        choosing = false;
        if (uri == null || !"content".equals(uri.getScheme())) { show("cached"); return; }
        prepare(false, uri);
    }

    // Never trust a cached file just because its name or length matches. Recheck on
    // every retry and on return from Settings, before handing it to either path.
    private void prepare(boolean direct, Uri destination) {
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
            if (direct) {
                post(id, () -> {
                    saving = false;
                    if (foreground) installVerified(update, file);
                    else show("cached");
                });
                return;
            }
            try {
                String state = export(update, file, destination);
                if (state == null) {
                    post(id, () -> { saving = false; chooseDestination(); });
                    return;
                }
                file.delete();
                post(id, () -> { saving = false; show(state); });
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

    private boolean allowed() {
        try { return packages.canRequestPackageInstalls(); }
        catch (RuntimeException restricted) { return false; }
    }

    private void installVerified(UpdateRelease update, File file) {
        if (!allowed()) {
            // This path is only reached from an explicit Update now / Install tap.
            // On return, resume() continues once or offers the manual fallback.
            try {
                settings = true;
                show("permission");
                activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + activity.getPackageName())));
            } catch (RuntimeException unavailable) {
                settings = false;
                show("blocked");
            }
            return;
        }
        installing = true;
        show("staging");
        final int id = ++attempt;
        job = worker.submit(() -> stage(id, update, file));
    }

    private void stage(int id, UpdateRelease update, File file) {
        int created = -1;
        try {
            PackageInstaller installer = packages.getPackageInstaller();
            PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(
                    PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            params.setAppPackageName(activity.getPackageName());
            params.setSize(update.bytes);
            if (Build.VERSION.SDK_INT >= 31) {
                params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_REQUIRED);
            }
            created = installer.createSession(params);
            try (PackageInstaller.Session session = installer.openSession(created);
                 OutputStream out = session.openWrite("base.apk", 0, update.bytes)) {
                update.copyVerified(file, out);
                session.fsync(out);
            }
            final int staged = created;
            // An abandoned screen must never cause an installer to open in the background.
            activity.runOnUiThread(() -> {
                if (!started || attempt != id || !foreground) {
                    abandon(staged);
                    if (started && attempt == id) finishInstall("cached");
                    return;
                }
                commit(staged);
            });
        } catch (IOException | RuntimeException failure) {
            if (created >= 0) abandon(created);
            post(id, () -> finishInstall(cache.getUsableSpace() < update.bytes ? "installSpace" : "failed"));
        }
    }

    private void commit(int staged) {
        sessionId = staged;
        try (PackageInstaller.Session session = packages.getPackageInstaller().openSession(staged)) {
            // The system supplies result extras. The mutable callback is explicit,
            // non-exported, and scoped to this single install session.
            Intent callback = new Intent(activity, Result.class).setAction(RESULT);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 31) flags |= PendingIntent.FLAG_MUTABLE;
            PendingIntent result = PendingIntent.getBroadcast(activity, staged, callback, flags);
            session.commit(result.getIntentSender());
            show("installing");
            watchResult();
        } catch (IOException | RuntimeException failure) {
            abandon(staged);
            finishInstall("failed");
        }
    }

    private void abandon(int session) {
        try { packages.getPackageInstaller().abandonSession(session); }
        catch (RuntimeException closed) { /* Android already released the session. */ }
    }

    private void confirm() {
        if (!foreground || pendingConfirmation == null) return;
        Intent confirmation = pendingConfirmation;
        pendingConfirmation = null;
        try { activity.startActivity(confirmation); }
        catch (RuntimeException unavailable) {
            abandon(sessionId);
            finishInstall("failed");
        }
    }

    private void watchResult() {
        // Keep just one check outstanding when Android opens and closes the installer.
        web.removeCallbacks(checkSession);
        web.postDelayed(checkSession, 5000);
    }

    private void checkSession() {
        // Some installers dismiss the system sheet without sending a final result.
        if (!started || !foreground || sessionId < 0) return;
        try {
            if (packages.getPackageInstaller().getSessionInfo(sessionId) == null) finishInstall("cached");
            else watchResult();
        } catch (RuntimeException unavailable) {
            finishInstall("failed");
        }
    }

    private void finishInstall(String state) {
        web.removeCallbacks(checkSession);
        installing = false;
        sessionId = -1;
        pendingConfirmation = null;
        show(state);
    }

    public static final class Result extends BroadcastReceiver {
        @Override public void onReceive(Context context, Intent intent) {
            // Replacing this app usually stops the old process before STATUS_SUCCESS.
            if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) {
                UpdateRelease.pruneCache(new File(context.getCacheDir(), CACHE_DIR), null, Long.MAX_VALUE);
                return;
            }
            GameUpdater owner = current.get();
            int session = intent.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, -1);
            if (owner == null || !owner.started || !RESULT.equals(intent.getAction()) ||
                    session < 0 || session != owner.sessionId) return;
            int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            switch (status) {
                case PackageInstaller.STATUS_PENDING_USER_ACTION:
                    owner.pendingConfirmation = intent.getParcelableExtra(Intent.EXTRA_INTENT);
                    if (owner.pendingConfirmation != null) owner.confirm();
                    else {
                        owner.abandon(session);
                        owner.finishInstall("failed");
                    }
                    break;
                case PackageInstaller.STATUS_SUCCESS:
                    UpdateRelease.pruneCache(owner.cache, null, Long.MAX_VALUE);
                    owner.finishInstall("idle");
                    break;
                case PackageInstaller.STATUS_FAILURE_ABORTED: owner.finishInstall("cached"); break;
                case PackageInstaller.STATUS_FAILURE_BLOCKED: owner.finishInstall("blocked"); break;
                case PackageInstaller.STATUS_FAILURE_STORAGE: owner.finishInstall("installSpace"); break;
                default: owner.finishInstall("failed");
            }
        }
    }

    private OutputStream openExport(Uri uri) throws IOException {
        // Truncate explicitly when the next build is smaller than the last one.
        OutputStream out = resolver.openOutputStream(uri, "wt");
        if (out == null) throw new IOException("Cannot open destination");
        return out;
    }

    private void copyVerified(UpdateRelease update, File file, Uri uri, OutputStream stream) throws IOException {
        try (OutputStream out = stream) {
            update.copyVerified(file, out);
        }
        try (InputStream in = resolver.openInputStream(uri)) {
            if (in == null) throw new IOException("Cannot check saved copy");
            update.verify(in);
        }
    }

    // Read the legacy digest -> URI record too. A matching filename alone never
    // grants permission to overwrite a file, even if the provider reuses an ID.
    private Uri reusableExport(boolean document) {
        for (Map.Entry<String, ?> entry : saved.getAll().entrySet()) {
            String digest = entry.getKey();
            if (!digest.matches("[0-9a-f]{64}") || !(entry.getValue() instanceof String)) continue;
            Uri uri = Uri.parse((String) entry.getValue());
            if (!"content".equals(uri.getScheme())) return null;
            if (!document && (Build.VERSION.SDK_INT < 29 || !MediaStore.AUTHORITY.equals(uri.getAuthority())
                    || !uri.getPathSegments().contains("downloads"))) return null;
            String[] columns = document ? new String[]{OpenableColumns.DISPLAY_NAME} :
                    new String[]{OpenableColumns.DISPLAY_NAME, MediaStore.MediaColumns.OWNER_PACKAGE_NAME,
                            MediaStore.MediaColumns.RELATIVE_PATH};
            try (Cursor row = resolver.query(uri, columns, null, null, null)) {
                if (row == null || !row.moveToFirst()) return null;
                String name = row.getString(0);
                String expected = saved.getString("name", null);
                if (expected == null) {
                    if (document || name == null || !name.matches("Dungeon-Explore-v[0-9]+\\.[0-9]+\\.[0-9]+\\.apk")) return null;
                } else if (!expected.equals(name)) return null;
                if (!document && (!activity.getPackageName().equals(row.getString(1))
                        || !(Environment.DIRECTORY_DOWNLOADS + "/").equals(row.getString(2)))) return null;
            } catch (RuntimeException inaccessible) { return null; }
            try (InputStream in = resolver.openInputStream(uri)) {
                if (in == null) return null;
                UpdateRelease.verifyExport(in, digest);
                return uri;
            } catch (IOException | RuntimeException changed) { return null; }
        }
        return null;
    }

    private void remember(UpdateRelease update, Uri uri, boolean document) {
        String name = EXPORT_NAME;
        try (Cursor row = resolver.query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (row != null && row.moveToFirst()) name = row.getString(0);
        } catch (RuntimeException unavailable) { /* The provider may not expose a display name. */ }
        saved.edit().clear().putString(update.sha256, uri.toString())
                .putString("name", name).putBoolean("document", document).apply();
    }

    private String export(UpdateRelease update, File file, Uri destination) throws IOException {
        boolean document = saved.getBoolean("document", false);
        if (destination == null && alreadySaved(update)) return document ? "saved" : "ready";
        Uri previous = destination == null ? reusableExport(document) : null;
        if (Thread.currentThread().isInterrupted()) throw new IOException("Save canceled");
        if (destination == null && previous == null && Build.VERSION.SDK_INT < 29) return null;
        if (destination != null || (document && previous != null)) {
            Uri target = destination != null ? destination : previous;
            copyVerified(update, file, target, openExport(target));
            if (destination != null) {
                // Only the one file chosen in the system picker, never its parent.
                try { resolver.takePersistableUriPermission(target, DOCUMENT_ACCESS); }
                catch (RuntimeException unavailable) { /* Ask again if the provider drops access. */ }
            }
            remember(update, target, true);
            return "saved";
        }
        publish(update, file, previous);
        return "ready";
    }

    // Android 10+. Reuse the original Downloads row, including versioned
    // installers from earlier builds. Hide the file while replacing its bytes.
    private void publish(UpdateRelease update, File file, Uri previous) throws IOException {
        ContentValues row = new ContentValues();
        row.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri uri = previous;
        if (uri == null) {
            row.put(MediaStore.MediaColumns.DISPLAY_NAME, EXPORT_NAME);
            row.put(MediaStore.MediaColumns.MIME_TYPE, APK_TYPE);
            row.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, row);
            if (uri == null) throw new IOException("Cannot create download");
        } else if (resolver.update(uri, row, null, null) != 1) {
            throw new IOException("Cannot replace download");
        }
        boolean complete = false, writing = false;
        try {
            OutputStream out = openExport(uri);
            writing = true;
            copyVerified(update, file, uri, out);
            row.clear();
            if (previous != null) row.put(MediaStore.MediaColumns.DISPLAY_NAME, EXPORT_NAME);
            row.put(MediaStore.MediaColumns.IS_PENDING, 0);
            if (resolver.update(uri, row, null, null) != 1) throw new IOException("Cannot finish download");
            complete = true;
            remember(update, uri, false);
        } finally {
            if (!complete) {
                // Discard a partial write. If we never opened the old file,
                // return the untouched installer to its previous visible state.
                if (previous == null || writing) resolver.delete(uri, null, null);
                else {
                    row.clear();
                    row.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    resolver.update(uri, row, null, null);
                }
            }
        }
    }

    private void openDownloads() {
        try { activity.startActivity(new Intent(DownloadManager.ACTION_VIEW_DOWNLOADS)); }
        catch (RuntimeException unavailable) { show("manual"); }
    }
}
