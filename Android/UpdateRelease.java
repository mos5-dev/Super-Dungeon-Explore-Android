package local.dungeon.explore;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InterruptedIOException;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Locale;
import javax.net.ssl.HttpsURLConnection;

/** The same public release as the friends' download link. Never follow an URL from release notes. */
final class UpdateRelease {
    private static final String REPO = "mos5-dev/Super-Dungeon-Explore-Android";
    private static final String API = "https://api.github.com/repos/" + REPO + "/releases/latest";
    private static final String APK = "Dungeon-Explore.apk";
    private static final String VERSION = "(0|[1-9][0-9]{0,8})\\.(0|[1-9][0-9]{0,8})\\.(0|[1-9][0-9]{0,8})";
    final String version, sha256;
    final long bytes;

    private UpdateRelease(String version, long bytes, String sha256) {
        this.version = version;
        this.bytes = bytes;
        this.sha256 = sha256;
    }

    // Pin the version we checked so a new release during download cannot change the file.
    private String url() {
        return "https://github.com/" + REPO + "/releases/download/v" + version + "/" + APK;
    }

    static boolean newer(String candidate, String installed) {
        if (!candidate.matches(VERSION) || !installed.matches(VERSION)) return false;
        String[] next = candidate.split("\\."), now = installed.split("\\.");
        for (int i = 0; i < 3; i++) {
            int comparison = Integer.compare(Integer.parseInt(next[i]), Integer.parseInt(now[i]));
            if (comparison != 0) return comparison > 0;
        }
        return false;
    }

    // A cached offer has the same restricted version, length and digest as a live one.
    // Its download URL is always reconstructed from the pinned repository and version.
    static UpdateRelease restore(String version, long bytes, String digest, String installed) throws IOException {
        if (!newer(version, installed) || bytes <= 0 || bytes > 1024L * 1024 * 1024
                || !digest.matches("[a-f0-9]{64}")) throw new IOException("Invalid release details");
        return new UpdateRelease(version, bytes, digest);
    }

    static UpdateRelease parse(String json, String installed) throws JSONException, IOException {
        JSONObject release = new JSONObject(json);
        String tag = release.getString("tag_name");
        if (!tag.matches("v" + VERSION) || release.getBoolean("draft") || release.getBoolean("prerelease")) {
            throw new IOException("Not a published numbered release");
        }
        String version = tag.substring(1);
        if (!newer(version, installed)) return null;
        JSONArray files = release.getJSONArray("assets");
        for (int i = 0; i < files.length(); i++) {
            JSONObject asset = files.getJSONObject(i);
            if (!APK.equals(asset.getString("name")) || !"uploaded".equals(asset.getString("state"))) continue;
            long size = asset.getLong("size");
            String digest = asset.getString("digest");
            if (!digest.startsWith("sha256:")) break;
            UpdateRelease update = restore(version, size, digest.substring(7), installed);
            if (update.url().equals(asset.getString("browser_download_url"))) return update;
        }
        throw new IOException("No matching signed release asset");
    }

    static final class Check {
        final UpdateRelease offer;
        final long retryAt;
        Check(UpdateRelease offer, long retryAt) {
            this.offer = offer;
            this.retryAt = retryAt;
        }
    }

    static final class RateLimited extends IOException {
        final long retryAt;
        RateLimited(long retryAt) {
            super("GitHub update checks paused");
            this.retryAt = retryAt;
        }
    }

    private static long seconds(String value) {
        if (value == null || !value.matches("[0-9]{1,12}")) return 0;
        return Long.parseLong(value) * 1000L;
    }

    // Translate the server's reset time into a local deadline even if the phone's
    // clock is off. Retry-After can be a duration or an HTTP date. Never use
    // X-RateLimit-Reset alone when requests remain in the hourly bucket.
    static long retryAt(int status, String remaining, String reset, String after,
                        long serverTime, long now) {
        boolean exhausted = "0".equals(remaining);
        if (status == 200 && !exhausted) return 0;
        long base = serverTime > 0 ? serverTime : now;
        long delay = exhausted ? seconds(reset) - base : 0;
        if (after != null) {
            long retry = seconds(after);
            if (retry == 0) {
                try {
                    retry = ZonedDateTime.parse(after, DateTimeFormatter.RFC_1123_DATE_TIME)
                            .toInstant().toEpochMilli() - base;
                } catch (DateTimeParseException ignored) { /* Fall back below. */ }
            }
            delay = Math.max(delay, retry);
        }
        // Missing or obsolete timing information on a throttled response.
        return now + (delay > 0 ? delay + 1000L : 60000L);
    }

    private static long retryAt(HttpsURLConnection connection, int status) {
        return retryAt(status, connection.getHeaderField("X-RateLimit-Remaining"),
                connection.getHeaderField("X-RateLimit-Reset"), connection.getHeaderField("Retry-After"),
                connection.getDate(), System.currentTimeMillis());
    }

    static Check latest(String installed) throws IOException, JSONException {
        HttpsURLConnection connection = connect(new URL(API), false);
        try (InputStream in = connection.getInputStream()) {
            ByteArrayOutputStream body = new ByteArrayOutputStream();
            byte[] block = new byte[8192];
            for (int n; (n = in.read(block)) != -1;) {
                if (body.size() + n > 512 * 1024) throw new IOException("Release response too large");
                body.write(block, 0, n);
            }
            return new Check(parse(new String(body.toByteArray(), StandardCharsets.UTF_8), installed),
                    retryAt(connection, 200));
        } finally {
            connection.disconnect();
        }
    }

    private static HttpsURLConnection connect(URL url, boolean binary) throws IOException {
        for (int hop = 0; hop < 4; hop++) {
            if (!"https".equals(url.getProtocol()) || url.getUserInfo() != null
                    || (url.getPort() != -1 && url.getPort() != 443)) throw new IOException("Invalid URL");
            String host = url.getHost();
            if (binary ? !("github.com".equals(host) || "release-assets.githubusercontent.com".equals(host)
                    || "objects.githubusercontent.com".equals(host)) : !"api.github.com".equals(host)) {
                throw new IOException("Unexpected download host");
            }
            HttpsURLConnection c = (HttpsURLConnection) url.openConnection();
            c.setConnectTimeout(binary ? 15000 : 5000);
            c.setReadTimeout(binary ? 30000 : 7000);
            c.setInstanceFollowRedirects(false);
            c.setUseCaches(false);
            c.setRequestProperty("User-Agent", "Dungeon-Explore-Android");
            c.setRequestProperty("Accept-Encoding", "identity");
            c.setRequestProperty("Accept", binary ? "application/octet-stream" : "application/vnd.github+json");
            try {
                int status = c.getResponseCode();
                if (status == 200) return c;
                if (!binary && (status == 429 || status == 403)) {
                    throw new RateLimited(retryAt(c, status));
                }
                String next = c.getHeaderField("Location");
                if (!binary || next == null || !(status == 301 || status == 302 || status == 303
                        || status == 307 || status == 308)) throw new IOException("GitHub HTTP " + status);
                url = new URL(url, next);
            } catch (IOException failure) {
                c.disconnect();
                throw failure;
            }
            c.disconnect();
        }
        throw new IOException("Too many redirects");
    }

    interface Progress { void report(long done); }

    // Only the updater's private directory belongs here. Keep a canceled download
    // for retry until a different release is offered or installation succeeds.
    static void pruneCache(File directory, File keep, long installedAt) {
        File[] files = directory.listFiles();
        if (files == null) return;
        for (File file : files) {
            String name = file.getName();
            if (!file.isFile()) continue;
            if (name.startsWith("update-") && name.endsWith(".part")) file.delete();
            else if (name.matches("[a-f0-9]{64}\\.apk") && !file.equals(keep)
                    && file.lastModified() <= installedAt) file.delete();
        }
    }

    void download(File target, Progress progress) throws IOException {
        HttpsURLConnection c = connect(new URL(url()), true);
        try (InputStream in = c.getInputStream()) {
            long length = c.getContentLengthLong();
            if (length >= 0 && length != bytes) throw new IOException("Download size changed");
            save(in, target, progress);
        } finally {
            c.disconnect();
        }
    }

    void save(InputStream in, File target, Progress progress) throws IOException {
        File part = File.createTempFile("update-", ".part", target.getParentFile());
        try {
            try (FileOutputStream out = new FileOutputStream(part)) {
                verifyStream(in, out, progress, bytes, sha256);
            }
            if (!part.renameTo(target)) throw new IOException("Cannot save update");
        } finally {
            part.delete();
        }
    }

    void verify(InputStream in) throws IOException {
        verifyStream(in, null, null, bytes, sha256);
    }

    void copyVerified(File file, OutputStream out) throws IOException {
        try (FileInputStream in = new FileInputStream(file)) {
            verifyStream(in, out, null, bytes, sha256);
        }
    }

    void verifyCached(File file) throws IOException {
        try (FileInputStream in = new FileInputStream(file)) {
            verify(in);
        }
    }

    private static void verifyStream(InputStream in, OutputStream out, Progress progress,
                                     long bytes, String sha256) throws IOException {
        MessageDigest digest;
        try { digest = MessageDigest.getInstance("SHA-256"); }
        catch (NoSuchAlgorithmException e) { throw new AssertionError(e); }
        long count = 0, last = -1;
        byte[] block = new byte[65536];
        for (int n; (n = in.read(block)) != -1;) {
            if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
            count += n;
            if (count > bytes) throw new IOException("Oversized update");
            digest.update(block, 0, n);
            if (out != null) out.write(block, 0, n);
            if (progress == null) continue;
            long percent = count * 100 / bytes;
            if (percent != last) {
                last = percent;
                progress.report(count);
            }
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : digest.digest()) hex.append(String.format(Locale.ROOT, "%02x", b & 255));
        if (count != bytes || !hex.toString().equals(sha256)) {
            throw new IOException("Update did not verify");
        }
    }
}
