package com.chessmind.app;

import android.Manifest;
import android.app.Activity;
import android.os.Build;
import android.webkit.WebView;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "BackgroundAnalysis",
    permissions = {
        @Permission(
            strings = { Manifest.permission.POST_NOTIFICATIONS },
            alias = "notifications"
        )
    }
)
public class BackgroundAnalysisPlugin extends Plugin {

    private boolean promptedNotificationPermissionInSession = false;

    @Override
    public void load() {
        super.load();
        AnalysisForegroundService.setEventListener(
            new AnalysisForegroundService.ServiceEventListener() {
                @Override
                public void onNativeProgress(JSONObject payload) {
                    JSObject js = safeFromJson(payload);
                    if (js != null) {
                        notifyListeners("nativeProgress", js);
                    }
                }

                @Override
                public void onNativeGameCompleted(JSONObject payload) {
                    JSObject js = safeFromJson(payload);
                    if (js != null) {
                        notifyListeners("nativeGameCompleted", js);
                    }
                }

                @Override
                public void onNativeBatchFinished(JSONObject payload) {
                    JSObject js = safeFromJson(payload);
                    if (js != null) {
                        notifyListeners("nativeBatchFinished", js);
                    }
                }
            }
        );
    }

    private static JSObject safeFromJson(JSONObject payload) {
        if (payload == null) {
            return null;
        }
        try {
            return JSObject.fromJSONObject(payload);
        } catch (JSONException e) {
            return null;
        }
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        JSObject data = new JSObject();
        data.put("isActive", true);
        notifyListeners("appStateChange", data);
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        JSObject data = new JSObject();
        data.put("isActive", false);
        notifyListeners("appStateChange", data);
    }

    @Override
    protected void handleOnDestroy() {
        AnalysisForegroundService.setEventListener(null);
        super.handleOnDestroy();
    }

    // =========================================================================
    // Native ARM64 Stockfish Self-Contained Batch Methods
    // =========================================================================

    @PluginMethod
    public void getNativeCapabilities(PluginCall call) {
        File bin = NativeStockfishEngine.resolveStockfishBinary(getContext());
        JSObject res = new JSObject();
        res.put("available", bin != null);
        res.put("threads", NativeStockfishEngine.computeSafeThreads());
        res.put("hashMb", NativeStockfishEngine.MOBILE_HASH_MB);
        res.put("maxWorkers", NativeStockfishEngine.MAX_NATIVE_WORKERS);
        res.put("cpuCores", Math.max(1, Runtime.getRuntime().availableProcessors()));
        res.put("binaryPath", bin != null ? bin.getAbsolutePath() : "");
        call.resolve(res);
    }

    @PluginMethod
    public void prepareNativeJob(PluginCall call) {
        boolean clearOldResults = call.getBoolean("clearOldResults", true);
        try {
            AnalysisForegroundService.prepareNewStagingJob(getContext(), clearOldResults);
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to prepare native analysis job: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void appendNativeJobChunk(PluginCall call) {
        try {
            JSONArray chunk = null;
            JSArray gamesArray = call.getArray("games");
            if (gamesArray != null) {
                chunk = new JSONArray(gamesArray.toString());
            } else {
                String gamesJson = call.getString("gamesJson", "");
                if (gamesJson != null && !gamesJson.isEmpty()) {
                    chunk = new JSONArray(gamesJson);
                }
            }
            int count = AnalysisForegroundService.appendStagingJobChunk(getContext(), chunk);
            JSObject res = new JSObject();
            res.put("appendedCount", count);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Failed to append native job chunk: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void startNativeBatch(PluginCall call) {
        try {
            int requestedWorkers = call.getInt("workerCount", 2);
            int clampedWorkers = NativeStockfishEngine.clampWorkerCount(requestedWorkers);

            JSONObject meta = new JSONObject();
            meta.put("jobId", call.getString("jobId", "job_" + System.currentTimeMillis()));
            meta.put("depth", call.getInt("depth", 14));
            meta.put("totalGames", call.getInt("totalGames", 1));
            meta.put("completedOffset", call.getInt("completedOffset", 0));
            meta.put("overallTotal", call.getInt("overallTotal", call.getInt("totalGames", 1)));
            meta.put("usePositionCache", call.getBoolean("usePositionCache", false));
            meta.put("workerCount", clampedWorkers);
            meta.put("language", call.getString("language", "ar"));

            AnalysisForegroundService.commitAndStartNativeBatch(getContext(), meta);

            if (
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                !promptedNotificationPermissionInSession &&
                getPermissionState("notifications") != PermissionState.GRANTED
            ) {
                promptedNotificationPermissionInSession = true;
                requestPermissionForAlias("notifications", call, "onNotificationPermissionResult");
                return;
            }

            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to start native Stockfish batch: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void setPaused(PluginCall call) {
        boolean paused = call.getBoolean("paused", false);
        AnalysisForegroundService.setPaused(getContext(), paused);
        call.resolve();
    }

    @PluginMethod
    public void getJobStatus(PluginCall call) {
        try {
            JSONObject status = AnalysisForegroundService.readJobStatus(getContext());
            JSObject js = JSObject.fromJSONObject(status);
            call.resolve(js != null ? js : new JSObject());
        } catch (JSONException e) {
            call.reject("Failed to read native job status: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void consumeCompletedResults(PluginCall call) {
        int maxGames = call.getInt("maxGames", 25);
        boolean autoDelete = call.getBoolean("autoDelete", true);
        try {
            JSONObject payload = AnalysisForegroundService.consumeCompletedResults(
                getContext(),
                maxGames,
                autoDelete
            );
            JSObject js = JSObject.fromJSONObject(payload);
            call.resolve(js != null ? js : new JSObject());
        } catch (Exception e) {
            call.reject("Failed to consume completed native results: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void deleteConsumedResults(PluginCall call) {
        try {
            JSArray arr = call.getArray("fileNames");
            List<String> names = new ArrayList<>();
            if (arr != null) {
                for (int i = 0; i < arr.length(); i++) {
                    String name = arr.optString(i, "");
                    if (name != null && !name.isEmpty()) {
                        names.add(name);
                    }
                }
            }
            int deleted = AnalysisForegroundService.deleteConsumedResultFiles(getContext(), names);
            JSObject res = new JSObject();
            res.put("deletedCount", deleted);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Failed to delete consumed native results: " + e.getMessage(), e);
        }
    }

    // =========================================================================
    // Legacy WebView WASM Fallback Methods (Preserved Intact)
    // =========================================================================

    @PluginMethod
    public void start(PluginCall call) {
        int total = Math.max(1, call.getInt("total", 1));
        String title = call.getString("title", "ChessMind");
        String body = call.getString("body", "");

        setWebViewBackgroundExecutionActive(true);
        AnalysisForegroundService.startAnalysis(getContext(), total, title, body);

        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            !promptedNotificationPermissionInSession &&
            getPermissionState("notifications") != PermissionState.GRANTED
        ) {
            promptedNotificationPermissionInSession = true;
            requestPermissionForAlias("notifications", call, "onNotificationPermissionResult");
            return;
        }

        call.resolve();
    }

    @PermissionCallback
    public void onNotificationPermissionResult(PluginCall call) {
        if (getPermissionState("notifications") == PermissionState.GRANTED) {
            AnalysisForegroundService.refreshActiveNotification(getContext());
        }
        call.resolve();
    }

    @PluginMethod
    public void updateProgress(PluginCall call) {
        int total = Math.max(1, call.getInt("total", 1));
        int current = Math.max(0, Math.min(total, call.getInt("current", 0)));
        String title = call.getString("title", "ChessMind");
        String body = call.getString("body", "");

        AnalysisForegroundService.updateProgress(getContext(), current, total, title, body);
        call.resolve();
    }

    @PluginMethod
    public void complete(PluginCall call) {
        String title = call.getString("title", "ChessMind");
        String body = call.getString("body", "");

        setWebViewBackgroundExecutionActive(false);
        AnalysisForegroundService.completeAnalysis(getContext(), title, body);
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        boolean clearNativeFiles = call.getBoolean("clearNativeFiles", true);
        setWebViewBackgroundExecutionActive(false);
        AnalysisForegroundService.stopAnalysis(getContext(), clearNativeFiles);
        call.resolve();
    }

    private void setWebViewBackgroundExecutionActive(boolean active) {
        Activity activity = getActivity();
        if (activity == null || bridge == null) {
            return;
        }
        activity.runOnUiThread(() -> {
            WebView webView = bridge.getWebView();
            if (webView == null) {
                return;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                webView.setRendererPriorityPolicy(
                    WebView.RENDERER_PRIORITY_IMPORTANT,
                    !active
                );
            }
            if (active) {
                webView.onResume();
                webView.resumeTimers();
            }
        });
    }
}
