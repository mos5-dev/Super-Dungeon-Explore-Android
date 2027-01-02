package local.dungeon.explore;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Locale;

/** Standalone release parsing and download checks. Requires a JVM and org.json. */
public final class UpdateReleaseTest {
    private static final byte[] FILE = {0, 1, 2, 3, -1};

    private static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    private static JSONObject metadata() throws Exception {
        StringBuilder hash = new StringBuilder("sha256:");
        for (byte b : MessageDigest.getInstance("SHA-256").digest(FILE)) {
            hash.append(String.format(Locale.ROOT, "%02x", b & 255));
        }
        JSONObject file = new JSONObject().put("name", "Dungeon-Explore.apk")
                .put("state", "uploaded").put("size", FILE.length).put("digest", hash.toString())
                .put("browser_download_url", "https://github.com/mos5-dev/Super-Dungeon-Explore-Android" +
                        "/releases/download/v0.10.0/Dungeon-Explore.apk");
        return new JSONObject().put("tag_name", "v0.10.0").put("prerelease", false).put("draft", false)
                .put("assets", new JSONArray().put(new JSONObject().put("name", "other.txt")).put(file));
    }

    private static void reject(JSONObject data) throws Exception {
        try {
            UpdateRelease.parse(data.toString(), "0.9.27");
            throw new AssertionError("Invalid update accepted");
        } catch (IOException expected) { /* Rejected before download. */ }
    }

    public static void main(String[] args) throws Exception {
        // The server clock is two minutes ahead of the phone.
        long now = 1700000000000L;
        long server = now + 120000L;
        check(UpdateRelease.retryAt(200, "59", "1700000420", null, server, now) == 0);
        check(UpdateRelease.retryAt(200, "0", "1700000420", null, server, now) == now + 301000L);
        check(UpdateRelease.retryAt(403, "0", "1700000420", null, server, now) == now + 301000L);
        check(UpdateRelease.retryAt(429, "0", "1700000420", "400", server, now) == now + 401000L);
        check(UpdateRelease.retryAt(429, "46", "1700000420", "30", server, now) == now + 31000L);
        check(UpdateRelease.retryAt(429, null, null, "Tue, 14 Nov 2023 22:16:20 GMT", server, now) == now + 61000L);
        check(UpdateRelease.retryAt(403, "0", "bad", "bad", server, now) == now + 60000L);
        check(UpdateRelease.retryAt(429, null, null, null, 0, now) == now + 60000L);
        check(UpdateRelease.retryAt(403, "0", "1699999999", null, 0, now) == now + 60000L);
        check(UpdateRelease.newer("0.10.0", "0.9.27"));
        check(UpdateRelease.newer("1.0.0", "0.99.9"));
        check(!UpdateRelease.newer("0.9.9", "0.9.27"));
        check(!UpdateRelease.newer("0.9.27", "0.9.27"));
        check(!UpdateRelease.newer("0.9.28-rc", "0.9.27"));
        check(UpdateRelease.parse(metadata().toString(), "0.10.0") == null);
        check(UpdateRelease.parse(metadata().toString(), "0.10.1") == null);
        reject(metadata().put("draft", true));
        reject(metadata().put("prerelease", true));
        reject(metadata().put("tag_name", "v0.11.0"));
        reject(metadata().put("tag_name", "v0.9.29-beta"));
        reject(metadata().put("assets", new JSONArray()));
        for (String key : new String[]{"browser_download_url", "digest", "name", "state", "size"}) {
            JSONObject data = metadata();
            data.getJSONArray("assets").getJSONObject(1).put(key, key.equals("size") ? 0 : "unexpected");
            reject(data);
        }

        UpdateRelease release = UpdateRelease.parse(metadata().toString(), "0.9.27");
        File folder = Files.createTempDirectory("apk-test").toFile();
        File file = new File(folder, "update.apk");
        try {
            for (byte[] bad : new byte[][]{ {0, 1}, {0, 1, 2, 3, 4}, {0, 1, 2, 3, -1, 0} }) {
                try {
                    release.save(new ByteArrayInputStream(bad), file, n -> {});
                    throw new AssertionError("Bad download accepted");
                } catch (IOException expected) { check(folder.list().length == 0); }
            }
            release.save(new ByteArrayInputStream(FILE), file, n -> check(n <= FILE.length));
            release.verifyCached(file);
            ByteArrayOutputStream copy = new ByteArrayOutputStream();
            release.copyVerified(file, copy);
            release.verify(new ByteArrayInputStream(copy.toByteArray()));
            check(Arrays.equals(FILE, copy.toByteArray()));
            try {
                release.verify(new ByteArrayInputStream(new byte[]{0, 1, 2, 3, 4}));
                throw new AssertionError("Damaged saved copy accepted");
            } catch (IOException expected) { /* Never stage an invalid APK. */ }
            check(Arrays.equals(FILE, Files.readAllBytes(file.toPath())));
            File old = new File(folder, release.sha256 + ".apk");
            File partial = new File(folder, "update-1.part");
            File other = new File(folder, "keep.apk");
            try {
                Files.write(old.toPath(), FILE);
                Files.write(other.toPath(), FILE);
                Files.write(partial.toPath(), FILE);
                UpdateRelease.pruneCache(folder, null, old.lastModified() - 1);
                check(old.exists() && !partial.exists() && other.exists());
                UpdateRelease.pruneCache(folder, old, Long.MAX_VALUE);
                check(old.exists());
                UpdateRelease.pruneCache(folder, null, old.lastModified());
                check(!old.exists() && other.exists());
            } finally {
                old.delete();
                partial.delete();
                other.delete();
            }
            System.out.println("GitHub retry timing, release selection, verified staging and offline cache cleanup passed.");
        } finally {
            file.delete();
            folder.delete();
        }
    }
}
