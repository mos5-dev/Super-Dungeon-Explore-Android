package local.dungeon.explore;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.WebView;

import org.json.JSONException;

import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/** Only an explicit title-screen request can start a verified self-update. */
public final class GameUpdater {
    private static final String LINK = "https://appassets.androidplatform.net/game/update/";
    private static final String CACHE_DIR = "apk-updates";
    private static final String RESULT = "local.dungeon.explore.UPDATE_RESULT";
    private static WeakReference<GameUpdater> current = new WeakReference<>(null);
    private final Activity activity;
    private final WebView web;
    private final PackageManager packages;
    private final File cache;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private Future<?> job;
    private UpdateRelease offer;
    private int attempt;
    private final ReleaseChecks checks;
    private long nextCheckAt;
    private boolean started, foreground, checking, manual, downloading, verifying;
    private boolean installing, settings;
    private int sessionId = -1;
    private Intent pendingConfirmation;
    private final Runnable checkSession = this::checkSession;

    GameUpdater(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        packages = activity.getPackageManager();
        cache = new File(activity.getCacheDir(), CACHE_DIR);
        checks = new ReleaseChecks(activity.getSharedPreferences("github-checks", Context.MODE_PRIVATE),
                UpdateRelease::latest);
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
            if (allowed()) prepare();
            else show("permission");
        } else if (pendingConfirmation != null) {
            confirm();
        } else if (sessionId >= 0) {
            watchResult();
        } else if (started && !busy() && !downloading && !checking
                && System.currentTimeMillis() >= nextCheckAt) {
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

    private boolean busy() { return verifying || installing || settings; }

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
                if (!checking && !downloading && offer != null) prepare();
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

    interface Fetcher {
        UpdateRelease.Check fetch(String installed) throws IOException, JSONException;
    }

    // Called on the update worker. The last successful check belongs to a particular
    // installed version. A server deadline belongs to the connection across upgrades.
    static final class ReleaseChecks {
        static final long FRESH = 4L * 60 * 60 * 1000;
        private final SharedPreferences saved;
        private final Fetcher fetcher;

        ReleaseChecks(SharedPreferences saved, Fetcher fetcher) {
            this.saved = saved;
            this.fetcher = fetcher;
        }

        UpdateRelease read(String installed, boolean explicit, long now) throws IOException, JSONException {
            long retry = saved.getLong("retryAt", 0);
            long checked = saved.getLong("checked", 0);
            boolean fresh = checked > 0 && now >= checked && now - checked < FRESH
                    && installed.equals(saved.getString("installed", ""));
            if (!explicit && fresh) {
                String version = saved.getString("offer", "");
                if (version.isEmpty()) return null;
                try {
                    return UpdateRelease.restore(version, saved.getLong("bytes", 0),
                            saved.getString("digest", ""), installed);
                } catch (IOException invalid) {
                    saved.edit().remove("checked").apply();
                }
            }
            // An explicit request bypasses freshness but must still respect GitHub.
            if (retry > now) throw new UpdateRelease.RateLimited(retry);
            UpdateRelease.Check result;
            try {
                result = fetcher.fetch(installed);
            } catch (UpdateRelease.RateLimited limited) {
                saved.edit().putLong("retryAt", limited.retryAt).apply();
                throw limited;
            }
            UpdateRelease next = result.offer;
            SharedPreferences.Editor record = saved.edit().clear().putString("installed", installed)
                    .putLong("checked", now).putLong("retryAt", result.retryAt);
            if (next != null) {
                record.putString("offer", next.version).putLong("bytes", next.bytes)
                        .putString("digest", next.sha256);
            }
            record.apply();
            return next;
        }

        long nextAutomatic() {
            return Math.max(saved.getLong("checked", 0) + FRESH, saved.getLong("retryAt", 0));
        }
    }

    private void check(boolean explicit) {
        if (explicit) {
            manual = true;
            show("checking");
        }
        if (checking) return;
        checking = true;
        final int id = ++attempt;
        job = worker.submit(() -> {
            try {
                PackageInfo installed = packages.getPackageInfo(activity.getPackageName(), 0);
                // Clear a completed update even if the replacement broadcast was missed
                // and the phone is now offline. Keep newer, uninstalled downloads.
                UpdateRelease.pruneCache(cache, null, installed.lastUpdateTime);
                UpdateRelease next = checks.read(installed.versionName, explicit, System.currentTimeMillis());
                long refresh = checks.nextAutomatic();
                File keep = next == null ? null : cached(next);
                UpdateRelease.pruneCache(cache, keep, Long.MAX_VALUE);
                boolean cached = keep != null && keep.length() == next.bytes;
                post(id, () -> {
                    checking = false;
                    nextCheckAt = refresh;
                    offer = next;
                    show(next == null ? (manual ? "current" : "latest") :
                            cached ? "cached" : "available");
                    manual = false;
                });
            } catch (UpdateRelease.RateLimited limit) {
                post(id, () -> {
                    checking = false;
                    nextCheckAt = limit.retryAt;
                    if (manual) show("limited", limit.retryAt);
                    else if (offer == null) show("idle");
                    manual = false;
                });
            } catch (Exception unavailable) {
                post(id, () -> {
                    checking = false;
                    // Transient failures are never cached as a successful check.
                    nextCheckAt = System.currentTimeMillis() + 60_000L;
                    if (manual) show("offline");
                    else if (offer == null) show("idle");
                    manual = false;
                });
            }
        });
    }

    private void download() {
        final UpdateRelease update = offer;
        final File file = cached(update);
        // A retry can race the last progress update. Never fetch a complete file again.
        if (file.isFile() && file.length() == update.bytes) { prepare(); return; }
        final int id = ++attempt;
        downloading = true;
        show("downloading");
        job = worker.submit(() -> {
            try {
                UpdateRelease.pruneCache(cache, null, Long.MAX_VALUE);
                if ((!cache.isDirectory() && !cache.mkdirs()) || cache.getUsableSpace() < update.bytes) {
                    post(id, () -> { downloading = false; show("space"); });
                    return;
                }
                update.download(file, done -> post(id, () -> show("downloading", done)));
                post(id, () -> {
                    downloading = false;
                    if (foreground) prepare();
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

    // Never trust a cached file just because its name or length matches. Recheck on
    // every retry and on return from Settings, before staging the installer.
    private void prepare() {
        final UpdateRelease update = offer;
        final File file = cached(update);
        if (file.length() != update.bytes) { show("retry"); return; }
        final int id = ++attempt;
        verifying = true;
        show("verifying");
        job = worker.submit(() -> {
            try {
                update.verifyCached(file);
                if (!matchesGame(file, update)) throw new IOException("Wrong game, version or signer");
            } catch (Exception invalid) {
                if (!Thread.currentThread().isInterrupted()) file.delete();
                post(id, () -> { verifying = false; show("invalid"); });
                return;
            }
            post(id, () -> {
                verifying = false;
                if (foreground) installVerified(update, file);
                else show("cached");
            });
        });
    }

    private boolean allowed() {
        try { return packages.canRequestPackageInstalls(); }
        catch (RuntimeException restricted) { return false; }
    }

    private void installVerified(UpdateRelease update, File file) {
        if (!allowed()) {
            // This path is only reached from an explicit Update now / Install tap.
            // On return, resume() continues once or leaves the private download ready for retry.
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
}
