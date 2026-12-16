package com.chessmind.app;

import android.os.Build;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(BackgroundAnalysisPlugin.class);
        registerPlugin(AppUpdaterPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        this.keepRunning = AnalysisForegroundService.isLegacyWebViewModeRunning();
    }

    @Override
    public void onResume() {
        super.onResume();
        this.keepRunning = AnalysisForegroundService.isLegacyWebViewModeRunning();
    }

    @Override
    public void onPause() {
        boolean legacyAnalyzing = AnalysisForegroundService.isLegacyWebViewModeRunning();
        this.keepRunning = legacyAnalyzing;
        super.onPause();
        if (legacyAnalyzing) {
            preserveWebViewWhileAnalyzing();
        }
    }

    @Override
    public void onStop() {
        boolean legacyAnalyzing = AnalysisForegroundService.isLegacyWebViewModeRunning();
        this.keepRunning = legacyAnalyzing;
        super.onStop();
        if (legacyAnalyzing) {
            preserveWebViewWhileAnalyzing();
        }
    }

    @Override
    public void onDestroy() {
        // Only stop legacy WebView-driven sessions when the Activity finishes;
        // self-contained native Stockfish batches run independently in AnalysisForegroundService.
        if (isFinishing() && AnalysisForegroundService.isLegacyWebViewModeRunning()) {
            AnalysisForegroundService.stopAnalysis(this, false);
        }
        super.onDestroy();
    }

    private void preserveWebViewWhileAnalyzing() {
        if (!AnalysisForegroundService.isLegacyWebViewModeRunning()) {
            return;
        }
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                webView.setRendererPriorityPolicy(
                    WebView.RENDERER_PRIORITY_IMPORTANT,
                    false
                );
            }
            webView.onResume();
            webView.resumeTimers();
        }
    }
}
