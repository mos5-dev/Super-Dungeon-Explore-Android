package local.dungeon.explore;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;
import android.webkit.WebView;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/** Activity-owned updater. All state changes and WebView callbacks happen on the main thread. */
public final class GameUpdater {
    private static final String LINK = "https://appassets.androidplatform.net/game/update/";
    private static final String RESULT = "local.dungeon.explore.UPDATE_RESULT";
    private static WeakReference<GameUpdater> current = new WeakReference<>(null);

    private final Activity activity;
    private final WebView web;
    private final PackageManager packages;
    private final File cache;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private Future<?> job;
    private UpdateRelease offer;
    private int attempt, sessionId = -1;
    private long checkedAt;
    private boolean started, foreground, checking, manual, downloading, installing, settings;
    private Intent pendingConfirmation;
    private boolean confirming;

    GameUpdater(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        packages = activity.getPackageManager();
        cache = new File(activity.getCacheDir(), "apk-updates");
        current = new WeakReference<>(this);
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
        if (settings) {
            settings = false;
            installOrPrompt();
        } else if (pendingConfirmation != null) {
            confirm();
        } else if (confirming) {
            // Some installers close without reporting a cancellation until much later.
            final int expected = sessionId;
            web.postDelayed(() -> {
                if (started && foreground && confirming && sessionId == expected) finish("ready");
            }, 3000);
        } else if (started && !installing && !downloading && !checking
                && SystemClock.elapsedRealtime() - checkedAt > 15 * 60 * 1000L) {
            check(false);
        }
    }

    void close() {
        started = false;
        attempt++;
        if (current.get() == this) current.clear();
        worker.shutdownNow();
    }

    // GameActivity only dispatches a top-level link tapped on the local game page.
    void onLink(String url) {
        if (!started || !foreground || installing || settings) return;
        if (url.equals(LINK + "check")) {
            if (!downloading) check(true);
        } else if (url.equals(LINK + "cancel")) {
            cancelDownload();
        } else if (!checking && !downloading && offer != null) {
            if (url.equals(LINK + "download")) download();
            if (url.equals(LINK + "install")) installOrPrompt();
            if (url.equals(LINK + "settings")) openSettings();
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
                boolean ready = keep != null && keep.length() == next.bytes;
                post(id, () -> {
                    checking = false;
                    offer = next;
                    show(next == null ? (manual ? "current" : "idle") : ready ? "ready" : "available");
                    manual = false;
                });
            } catch (Exception unavailable) {
                // A failed background check must never cover the game or block offline play.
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
                    if (foreground) installOrPrompt();
                    else show("ready");
                });
            } catch (IOException | RuntimeException failure) {
                post(id, () -> { downloading = false; show("retry"); });
            }
        });
    }

    private void openSettings() {
        if (packages.canRequestPackageInstalls()) {
            installOrPrompt();
            return;
        }
        try {
            settings = true;
            activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + activity.getPackageName())));
        } catch (RuntimeException unavailable) {
            settings = false;
            show("blocked");
        }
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

    private void installOrPrompt() {
        if (offer == null || installing || !foreground) return;
        final UpdateRelease update = offer;
        final File file = cached(update);
        if (file.length() != update.bytes) { show("retry"); return; }
        if (!packages.canRequestPackageInstalls()) { show("permission"); return; }
        final int id = ++attempt;
        installing = true;
        show("verifying");
        job = worker.submit(() -> {
            try {
                update.verifyCached(file);
                if (!matchesGame(file, update)) throw new IOException("Wrong game, version or signer");
            } catch (Exception invalid) {
                if (!Thread.currentThread().isInterrupted()) file.delete();
                post(id, () -> { installing = false; show("invalid"); });
                return;
            }
            stageInstall(id, file);
        });
    }

    private void stageInstall(int id, File file) {
        PackageInstaller installer = packages.getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(
                PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(activity.getPackageName());
        params.setSize(file.length());
        if (Build.VERSION.SDK_INT >= 31) {
            params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_REQUIRED);
        }
        int created = -1;
        try {
            created = installer.createSession(params);
            try (PackageInstaller.Session session = installer.openSession(created);
                 FileInputStream in = new FileInputStream(file);
                 OutputStream out = session.openWrite("base.apk", 0, file.length())) {
                byte[] block = new byte[65536];
                for (int n; (n = in.read(block)) != -1;) {
                    if (Thread.currentThread().isInterrupted()) throw new IOException("Activity closed");
                    out.write(block, 0, n);
                }
                session.fsync(out);
            }
            final int staged = created;
            activity.runOnUiThread(() -> {
                if (!started || attempt != id || !foreground) {
                    abandon(installer, staged);
                    installing = false;
                    if (started) show("ready");
                    return;
                }
                try (PackageInstaller.Session session = installer.openSession(staged)) {
                    sessionId = staged;
                    // Android fills in the result extras. Limit the mutable intent to our private receiver.
                    Intent callback = new Intent(activity, Result.class).setAction(RESULT);
                    int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                    if (Build.VERSION.SDK_INT >= 31) flags |= PendingIntent.FLAG_MUTABLE;
                    PendingIntent result = PendingIntent.getBroadcast(activity, staged, callback, flags);
                    show("installing");
                    session.commit(result.getIntentSender());
                } catch (IOException | RuntimeException failure) {
                    abandon(installer, staged);
                    finish("failed");
                }
            });
        } catch (IOException | RuntimeException failure) {
            if (created >= 0) abandon(installer, created);
            post(id, () -> finish(cache.getUsableSpace() < file.length() ? "storage" : "failed"));
        }
    }

    private static void abandon(PackageInstaller installer, int id) {
        try { installer.abandonSession(id); }
        catch (RuntimeException alreadyClosed) { /* Android already discarded it. */ }
    }

    private void confirm() {
        if (!foreground || pendingConfirmation == null) return;
        Intent confirmation = pendingConfirmation;
        pendingConfirmation = null;
        confirming = true;
        try { activity.startActivity(confirmation); }
        catch (RuntimeException failure) {
            abandon(packages.getPackageInstaller(), sessionId);
            finish("failed");
        }
    }

    private void finish(String state) {
        sessionId = -1;
        pendingConfirmation = null;
        confirming = false;
        installing = false;
        show(state);
    }

    public static final class Result extends BroadcastReceiver {
        @Override public void onReceive(Context context, Intent intent) {
            GameUpdater owner = current.get();
            if (owner == null || !RESULT.equals(intent.getAction()) || owner.sessionId < 0
                    || owner.sessionId != intent.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, -1)) return;
            int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                owner.pendingConfirmation = intent.getParcelableExtra(Intent.EXTRA_INTENT);
                if (owner.pendingConfirmation == null) owner.finish("failed");
                else owner.confirm();
            } else if (status == PackageInstaller.STATUS_SUCCESS) {
                owner.finish("idle");
            } else if (status == PackageInstaller.STATUS_FAILURE_ABORTED) {
                owner.finish("ready");
            } else if (status == PackageInstaller.STATUS_FAILURE_STORAGE) {
                owner.finish("storage");
            } else {
                owner.finish("failed");
            }
        }
    }
}
