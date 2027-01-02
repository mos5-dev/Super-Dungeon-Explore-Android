package local.dungeon.explore;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.IOException;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;

import static org.junit.Assert.*;

/** No live requests. Recreating ReleaseChecks exercises the persisted Android state. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {26, 35}, manifest = Config.NONE)
public class ReleaseChecksTest {
    private static final long START = 1700000000000L;
    private static final long END = START + 4 * 60 * 60 * 1000;
    private static final String INSTALLED = "0.9.36";
    private SharedPreferences saved;
    private int calls;
    private UpdateRelease.Check response;
    private IOException failure;

    @Before public void setUp() {
        saved = RuntimeEnvironment.getApplication().getSharedPreferences("checks", Context.MODE_PRIVATE);
        saved.edit().clear().commit();
        response = new UpdateRelease.Check(null, 0);
    }

    private GameUpdater.ReleaseChecks restart() {
        return new GameUpdater.ReleaseChecks(saved, version -> {
            calls++;
            if (failure != null) throw failure;
            return response;
        });
    }

    private UpdateRelease offer() throws IOException {
        return UpdateRelease.restore("0.10.0", 51,
                "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", INSTALLED);
    }

    @Test public void successfulCheckSurvivesRestartsUntilFourHours() throws Exception {
        assertNull(restart().read(INSTALLED, false, START));
        assertEquals(END, restart().nextAutomatic());
        for (int i = 0; i < 50; i++) assertNull(restart().read(INSTALLED, false, END - 1));
        assertEquals(1, calls);
        restart().read(INSTALLED, false, END);
        assertEquals(2, calls);
    }

    @Test public void manualRefreshAndNewVersionBypassFreshness() throws Exception {
        restart().read(INSTALLED, false, START);
        response = new UpdateRelease.Check(offer(), 0);
        assertEquals("0.10.0", restart().read(INSTALLED, true, START + 10).version);
        UpdateRelease restored = restart().read(INSTALLED, false, START + 20);
        assertEquals(offer().sha256, restored.sha256);
        assertEquals(51, restored.bytes);
        assertEquals(2, calls);
        response = new UpdateRelease.Check(null, 0);
        assertNull(restart().read("0.10.0", false, START + 30));
        assertEquals(3, calls);
    }

    @Test public void rateLimitCoversManualAndAutomaticRequestsUntilDeadline() throws Exception {
        long deadline = START + 123000L;
        failure = new UpdateRelease.RateLimited(deadline);
        for (boolean manual : new boolean[]{false, true, false, true}) {
            try {
                restart().read(INSTALLED, manual, START + calls);
                fail("Must wait");
            } catch (UpdateRelease.RateLimited limit) {
                assertEquals(deadline, limit.retryAt);
            }
        }
        assertEquals(1, calls);
        failure = null;
        assertNull(restart().read(INSTALLED, true, deadline));
        assertEquals(2, calls);
    }

    @Test public void lastAllowedRequestKeepsTheOfferButBlocksMoreChecks() throws Exception {
        response = new UpdateRelease.Check(offer(), START + 60000);
        restart().read(INSTALLED, false, START);
        assertEquals("0.10.0", restart().read(INSTALLED, false, START + 1).version);
        try {
            restart().read(INSTALLED, true, START + 2);
            fail("Request while exhausted");
        } catch (UpdateRelease.RateLimited expected) {
            assertEquals(START + 60000, expected.retryAt);
        }
        assertEquals(1, calls);
    }

    @Test public void offlineOrCorruptDataCannotReportSuccess() throws Exception {
        failure = new IOException("Offline");
        try {
            restart().read(INSTALLED, false, START);
            fail("Network error ignored");
        } catch (IOException expected) { assertEquals("Offline", expected.getMessage()); }
        failure = null;
        response = new UpdateRelease.Check(offer(), 0);
        assertNotNull(restart().read(INSTALLED, false, START + 1));
        saved.edit().putString("digest", "bad").commit();
        response = new UpdateRelease.Check(null, 0);
        assertNull(restart().read(INSTALLED, false, START + 2));
        assertEquals(3, calls);
    }

    @Test public void phoneClockMovingBackwardsExpiresCachedSuccess() throws Exception {
        restart().read(INSTALLED, false, START);
        restart().read(INSTALLED, false, START - 1000);
        assertEquals(2, calls);
    }
}
