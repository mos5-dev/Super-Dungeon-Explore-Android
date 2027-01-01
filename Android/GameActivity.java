package local.dungeon.explore;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.res.AssetManager;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.TextView;
import android.view.Gravity;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

// Only the native updater contacts GitHub. The game WebView only loads packaged
// assets, and never gets a JavaScript interface, a remote page or file access.
public final class GameActivity extends Activity {
    private static final int NIGHT = 0xff101932;
    private static final String MAIN = "https://appassets.androidplatform.net/game/index.html";
    private WebView game;
    private GameUpdater updates;
    private boolean prompting;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(NIGHT);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets pad = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(pad.left, pad.top, pad.right, pad.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        game = new WebView(this);
        updates = new GameUpdater(this, game);
        game.setBackgroundColor(NIGHT);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings cfg = game.getSettings();
        cfg.setJavaScriptEnabled(true);
        cfg.setDomStorageEnabled(true);
        cfg.setAllowContentAccess(false);
        cfg.setAllowFileAccess(false);
        cfg.setGeolocationEnabled(false);
        cfg.setCacheMode(WebSettings.LOAD_NO_CACHE);
        cfg.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        cfg.setTextZoom(100);
        root.addView(game, new FrameLayout.LayoutParams(-1, -1));

        FrameLayout splash = new FrameLayout(this);
        splash.setBackgroundColor(NIGHT);
        ImageView mark = new ImageView(this);
        mark.setImageResource(R.drawable.dragon);
        int dp = (int)(getResources().getDisplayMetrics().density * 138);
        FrameLayout.LayoutParams img = new FrameLayout.LayoutParams(dp,dp,Gravity.CENTER);
        img.bottomMargin=dp/3;
        splash.addView(mark,img);
        TextView label = new TextView(this);
        label.setText("Opening your dungeon…");
        label.setTextColor(0xffffda88);
        label.setTextSize(17);
        FrameLayout.LayoutParams note = new FrameLayout.LayoutParams(-2,-2,Gravity.CENTER);
        note.topMargin=dp/2;
        splash.addView(label,note);
        root.addView(splash, new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView web, WebResourceRequest request) {
                if (request.isForMainFrame() && request.hasGesture() && MAIN.equals(web.getUrl())
                        && "GET".equals(request.getMethod())) {
                    updates.onLink(request.getUrl().toString());
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView web, WebResourceRequest request) {
                if (MAIN.equals(request.getUrl().toString()) && request.isForMainFrame()) {
                    try {
                        return new WebResourceResponse("text/html", "utf-8", 200, "OK",
                                Collections.singletonMap("Content-Security-Policy",
                                        "default-src 'self' blob: data:; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
                                        "object-src 'none'; base-uri 'none'; frame-src 'none'; form-action 'none'"),
                                getAssets().open("Play.html", AssetManager.ACCESS_STREAMING));
                    } catch (IOException missing) { /* fail closed */ }
                }
                final String url = request.getUrl().toString();
                final String prefix = MAIN.substring(0, MAIN.lastIndexOf('/') + 1);
                if (!request.isForMainFrame() && url.startsWith(prefix)) {
                    String asset = url.substring(prefix.length());
                    if (asset.matches("((Art|Engine|Models|Studio|piece-[A-Za-z0-9_-]+)\\.js|art-[A-Za-z0-9_-]+\\.webp)")) {
                        boolean image = asset.endsWith(".webp");
                        try {
                            return new WebResourceResponse(image ? "image/webp" : "application/javascript",
                                    image ? null : "utf-8", getAssets().open(asset, AssetManager.ACCESS_STREAMING));
                        } catch (IOException missing) { /* fail closed */ }
                    }
                }
                return new WebResourceResponse("text/plain","utf-8",404,"Unavailable",
                        Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView web, String url) {
                if (!MAIN.equals(url)) return;
                web.evaluateJavascript("typeof window.dungeonBack === 'function' && !!document.querySelector('.home, #sheetToggle')", value -> {
                    if ("true".equals(value)) {
                        root.removeView(splash);
                        web.requestFocus();
                        updates.start();
                    } else {
                        label.setText("Couldn’t start the game. Update Android System WebView and tap to retry.");
                        label.setGravity(Gravity.CENTER);
                        splash.setOnClickListener(v -> web.reload());
                    }
                });
            }
        });
        if (Build.VERSION.SDK_INT >= 33) registerBack();
        game.loadUrl(MAIN);
    }
    private void registerBack() {
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::navigateBack);
    }
    @Override public void onBackPressed() { navigateBack(); }
    private void navigateBack() {
        if (game == null || prompting) return;
        if (updates != null && updates.cancelDownload()) return;
        game.evaluateJavascript("window.dungeonBack && window.dungeonBack()", answer -> {
            if (!"\"root\"".equals(answer) || isFinishing() || isDestroyed() || prompting) return;
            prompting=true;
            AlertDialog dialog = new AlertDialog.Builder(this)
                .setTitle("Leave Dungeon Explore?")
                .setMessage("The game will stay in the background.")
                .setNegativeButton("Stay", null)
                .setPositiveButton("Minimize", (d,which) -> moveTaskToBack(true)).create();
            dialog.setOnDismissListener(d -> prompting=false);
            dialog.show();
        });
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (updates != null && request == GameUpdater.SAVE_APK) {
            updates.saveResult(result == RESULT_OK && data != null ? data.getData() : null);
        }
    }
    @Override protected void onPause() {
        if (updates != null) updates.pause();
        if (game != null) { game.onPause(); game.pauseTimers(); }
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if (game != null) { game.resumeTimers(); game.onResume(); }
        if (updates != null) updates.resume();
    }
    @Override protected void onDestroy() {
        if (updates != null) updates.close();
        if (game != null) {
            ((FrameLayout)game.getParent()).removeView(game);
            game.destroy();
            game=null;
        }
        super.onDestroy();
    }
}
