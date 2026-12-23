package com.chessmind.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.SystemClock;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class AnalysisForegroundService extends Service {

    public static final String ACTION_START = "com.chessmind.app.action.START_ANALYSIS";
    public static final String ACTION_START_NATIVE_BATCH = "com.chessmind.app.action.START_NATIVE_BATCH";
    public static final String ACTION_STOP = "com.chessmind.app.action.STOP_ANALYSIS";

    private static final String PROGRESS_CHANNEL_ID = "chessmind_analysis_progress";
    private static final String COMPLETE_CHANNEL_ID = "chessmind_analysis_complete";

    private static final int PROGRESS_NOTIFICATION_ID = 4101;
    private static final int COMPLETE_NOTIFICATION_ID = 4102;

    // 15-minute rolling safety cap refreshed per game and every few plies
    private static final long WAKE_LOCK_SAFETY_TIMEOUT_MS = 15L * 60L * 1000L;

    private static final String JOB_DIR_NAME = "native_analysis";
    private static final String RESULTS_DIR_NAME = "native_analysis_results";
    private static final String STAGING_JOB_FILE = "staging_job.ndjson";
    private static final String ACTIVE_JOB_FILE = "active_job.ndjson";
    private static final String ACTIVE_META_FILE = "active_job_meta.json";
    private static final String STATUS_FILE = "native_analysis_status.json";

    public interface ServiceEventListener {
        void onNativeProgress(JSONObject payload);
        void onNativeGameCompleted(JSONObject payload);
        void onNativeBatchFinished(JSONObject payload);
    }

    private static final class WorkerState {
        final int workerId;
        volatile String state; // "booting" | "analyzing" | "paused" | "idle" | "done" | "error"
        volatile String gameId;
        volatile int ply;
        volatile int totalPlies;
        volatile long nps;
        volatile int cacheHits;
        volatile int cacheMisses;
        volatile String engineId;

        WorkerState(int workerId) {
            this.workerId = workerId;
            this.state = "booting";
            this.gameId = "";
            this.ply = 0;
            this.totalPlies = 0;
            this.nps = 0L;
            this.cacheHits = 0;
            this.cacheMisses = 0;
            this.engineId = "Stockfish ARM64";
        }

        JSONObject toJson() throws JSONException {
            JSONObject obj = new JSONObject();
            obj.put("workerId", workerId);
            obj.put("state", state != null ? state : "idle");
            obj.put("gameId", gameId != null ? gameId : "");
            obj.put("ply", Math.max(0, ply));
            obj.put("totalPlies", Math.max(0, totalPlies));
            obj.put("nps", Math.max(0L, nps));
            obj.put("cacheHits", Math.max(0, cacheHits));
            obj.put("cacheMisses", Math.max(0, cacheMisses));
            obj.put("engineId", engineId != null ? engineId : "Stockfish ARM64");
            return obj;
        }
    }

    private static final AtomicLong RUN_GENERATION = new AtomicLong(0L);
    private static final Object PAUSE_LOCK = new Object();
    private static final Object FILE_IO_LOCK = new Object();
    private static final Object ACTIVE_ENGINES_LOCK = new Object();
    private static final List<NativeStockfishEngine> ACTIVE_NATIVE_ENGINES = new ArrayList<>();

    private static volatile boolean legacyRunning = false;
    private static volatile boolean nativeBatchRunning = false;
    private static volatile boolean nativeBatchPaused = false;
    private static volatile AnalysisForegroundService activeInstance = null;
    private static volatile List<WorkerState> activeWorkerStates = new ArrayList<>();
    private static volatile ServiceEventListener eventListener = null;

    private static volatile int latestCurrent = 0;
    private static volatile int latestTotal = 1;
    private static volatile String latestTitle = "ChessMind";
    private static volatile String latestBody = "";

    private PowerManager.WakeLock wakeLock;
    private ExecutorService batchExecutor;

    public static void setEventListener(ServiceEventListener listener) {
        eventListener = listener;
    }

    public static boolean isRunning() {
        return legacyRunning || nativeBatchRunning;
    }

    public static boolean isNativeBatchRunning() {
        return nativeBatchRunning;
    }

    public static boolean isLegacyWebViewModeRunning() {
        return legacyRunning && !nativeBatchRunning;
    }

    public static File getJobDir(Context context) {
        File dir = new File(context.getFilesDir(), JOB_DIR_NAME);
        if (!dir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        return dir;
    }

    public static File getResultsDir(Context context) {
        File dir = new File(context.getFilesDir(), RESULTS_DIR_NAME);
        if (!dir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        return dir;
    }

    public static String fileNameForGameId(String gameId) {
        if (gameId == null || gameId.isEmpty()) {
            return "unknown_game.json";
        }
        if (gameId.length() <= 80 && gameId.matches("^[a-zA-Z0-9_-]+$")) {
            return gameId + ".json";
        }
        String sanitized = gameId.replaceAll("[^a-zA-Z0-9_-]", "_");
        if (sanitized.length() > 64) {
            sanitized = sanitized.substring(0, 64);
        }
        String hashHex = Integer.toHexString(gameId.hashCode());
        return sanitized + "_" + hashHex + ".json";
    }

    public static void prepareNewStagingJob(Context context, boolean clearOldResults) throws IOException {
        synchronized (FILE_IO_LOCK) {
            File jobDir = getJobDir(context);
            File staging = new File(jobDir, STAGING_JOB_FILE);
            if (staging.exists() && !staging.delete()) {
                throw new IOException("Unable to reset staging job file");
            }
            if (clearOldResults) {
                clearAllResultFiles(context);
            }
        }
    }

    public static int appendStagingJobChunk(Context context, JSONArray gamesChunk) throws IOException, JSONException {
        if (gamesChunk == null || gamesChunk.length() == 0) {
            return 0;
        }
        synchronized (FILE_IO_LOCK) {
            File staging = new File(getJobDir(context), STAGING_JOB_FILE);
            int written = 0;
            try (
                FileOutputStream fos = new FileOutputStream(staging, true);
                BufferedWriter writer = new BufferedWriter(
                    new OutputStreamWriter(fos, StandardCharsets.UTF_8)
                )
            ) {
                for (int i = 0; i < gamesChunk.length(); i++) {
                    JSONObject gameObj = gamesChunk.optJSONObject(i);
                    if (gameObj == null) {
                        continue;
                    }
                    writer.write(gameObj.toString());
                    writer.write('\n');
                    written++;
                }
                writer.flush();
                fos.getFD().sync();
            }
            return written;
        }
    }

    public static void commitAndStartNativeBatch(Context context, JSONObject meta)
        throws IOException, JSONException {
        if (context == null) {
            throw new IOException("Context is null");
        }
        Context appContext = context.getApplicationContext();

        // Cancel any previous running job before committing the new job files
        cancelActiveNativeEngineInternal();

        String jobId = meta.optString("jobId", "job_" + System.currentTimeMillis());
        int depth = Math.max(8, Math.min(24, meta.optInt("depth", 14)));
        int totalGames = Math.max(1, meta.optInt("totalGames", 1));
        int completedOffset = Math.max(0, meta.optInt("completedOffset", 0));
        int overallTotal = Math.max(totalGames + completedOffset, meta.optInt("overallTotal", totalGames + completedOffset));
        int configuredWorkers = NativeStockfishEngine.clampWorkerCount(meta.optInt("workerCount", 2));
        int effectiveWorkers = Math.max(1, Math.min(configuredWorkers, totalGames));
        int threadsPerWorker = NativeStockfishEngine.computeSafeThreadsForWorkers(effectiveWorkers);
        int hashMbPerWorker = NativeStockfishEngine.computeSafeHashMbForWorkers(effectiveWorkers);
        meta.put("workerCount", configuredWorkers);
        String lang = meta.optString("language", "ar");
        boolean isAr = !"en".equalsIgnoreCase(lang);

        List<WorkerState> initialWorkers = new ArrayList<>(effectiveWorkers);
        for (int i = 1; i <= effectiveWorkers; i++) {
            initialWorkers.add(new WorkerState(i));
        }
        activeWorkerStates = initialWorkers;

        synchronized (FILE_IO_LOCK) {
            File jobDir = getJobDir(appContext);
            File staging = new File(jobDir, STAGING_JOB_FILE);
            File activeJob = new File(jobDir, ACTIVE_JOB_FILE);
            if (!staging.exists()) {
                throw new IOException("Staging job file does not exist");
            }
            if (activeJob.exists() && !activeJob.delete()) {
                throw new IOException("Unable to overwrite previous active job file");
            }
            if (!staging.renameTo(activeJob)) {
                throw new IOException("Unable to promote staging job file to active job");
            }

            File metaFile = new File(jobDir, ACTIVE_META_FILE);
            writeJsonAtomically(metaFile, meta);

            JSONObject initialStatus = buildMultiWorkerStatusJson(
                jobId,
                "running",
                0,
                totalGames,
                completedOffset,
                overallTotal,
                depth,
                configuredWorkers,
                threadsPerWorker,
                hashMbPerWorker,
                "Stockfish ARM64",
                initialWorkers,
                System.currentTimeMillis(),
                0L,
                isAr ? "ar" : "en",
                ""
            );
            writeStatusAtomically(appContext, initialStatus);
        }

        ensureChannels(appContext);
        NotificationManager manager = appContext.getSystemService(NotificationManager.class);
        if (manager != null) {
            manager.cancel(COMPLETE_NOTIFICATION_ID);
        }
        latestCurrent = completedOffset;
        latestTotal = overallTotal;
        latestTitle = formatProgressTitle(isAr, completedOffset, overallTotal);
        latestBody = formatProgressBody(isAr, completedOffset, overallTotal, depth, false);

        legacyRunning = false;
        nativeBatchPaused = false;
        nativeBatchRunning = true;

        Intent intent = new Intent(appContext, AnalysisForegroundService.class);
        intent.setAction(ACTION_START_NATIVE_BATCH);
        try {
            ContextCompat.startForegroundService(appContext, intent);
        } catch (Exception e) {
            nativeBatchRunning = false;
            throw new IOException("Failed to start AnalysisForegroundService: " + e.getMessage(), e);
        }
    }

    public static void setPaused(Context context, boolean paused) {
        if (!nativeBatchRunning) {
            return;
        }
        nativeBatchPaused = paused;
        List<WorkerState> snapshot = activeWorkerStates;
        for (WorkerState ws : snapshot) {
            if (paused) {
                if ("analyzing".equals(ws.state) || "booting".equals(ws.state)) {
                    ws.state = "paused";
                }
            } else {
                if ("paused".equals(ws.state)) {
                    ws.state = ws.gameId != null && !ws.gameId.isEmpty() ? "analyzing" : "booting";
                }
            }
        }
        synchronized (PAUSE_LOCK) {
            PAUSE_LOCK.notifyAll();
        }

        AnalysisForegroundService instance = activeInstance;
        if (instance != null) {
            if (paused) {
                instance.releaseWakeLock();
            } else {
                instance.acquireWakeLock();
            }
        }

        if (context != null) {
            Context appContext = context.getApplicationContext();
            try {
                JSONObject status = readRawStatusFile(appContext);
                if (status != null) {
                    status.put("state", paused ? "paused" : "running");
                    status.put("updatedAtMs", System.currentTimeMillis());
                    attachWorkersSummaryToStatus(status, snapshot);
                    writeStatusAtomically(appContext, status);

                    boolean isAr = !"en".equalsIgnoreCase(status.optString("language", "ar"));
                    int overallDone = status.optInt("overallCompleted", latestCurrent);
                    int overallTot = Math.max(1, status.optInt("overallTotal", latestTotal));
                    int depth = status.optInt("depth", 14);
                    latestCurrent = overallDone;
                    latestTotal = overallTot;
                    latestTitle = formatProgressTitle(isAr, overallDone, overallTot);
                    latestBody = formatProgressBody(isAr, overallDone, overallTot, depth, paused);
                    postProgressNotificationIfPermitted(
                        appContext,
                        latestCurrent,
                        latestTotal,
                        latestTitle,
                        latestBody
                    );
                    emitProgressToListener(status);
                }
            } catch (Exception ignored) {
                // ignore status update errors
            }
        }
    }

    public static JSONObject readJobStatus(Context context) {
        Context appContext = context.getApplicationContext();
        boolean binaryAvailable = NativeStockfishEngine.resolveStockfishBinary(appContext) != null;
        int pendingResultsCount = countPendingResultFiles(appContext);

        JSONObject status = readRawStatusFile(appContext);
        if (status == null) {
            status = new JSONObject();
            try {
                status.put("jobId", "");
                status.put("state", "idle");
                status.put("completedCount", 0);
                status.put("totalCount", 0);
                status.put("overallCompleted", 0);
                status.put("overallTotal", 0);
                status.put("depth", 14);
                status.put("configuredWorkers", 0);
                status.put("activeWorkers", 0);
                status.put("threads", NativeStockfishEngine.computeSafeThreads());
                status.put("hashMb", NativeStockfishEngine.MOBILE_HASH_MB);
                status.put("engineId", "Stockfish ARM64");
                status.put("totalNps", 0L);
                status.put("workers", new JSONArray());
            } catch (JSONException ignored) {
                // ignore
            }
        } else {
            String recordedState = status.optString("state", "idle");
            if (
                ("running".equals(recordedState) || "paused".equals(recordedState)) &&
                !nativeBatchRunning
            ) {
                try {
                    status.put("state", "interrupted");
                    attachWorkersSummaryToStatus(status, new ArrayList<>());
                } catch (JSONException ignored) {
                    // ignore
                }
            } else if (nativeBatchRunning) {
                try {
                    attachWorkersSummaryToStatus(status, activeWorkerStates);
                } catch (JSONException ignored) {
                    // ignore
                }
            }
        }

        try {
            status.put("nativeEngineAvailable", binaryAvailable);
            status.put("serviceRunning", nativeBatchRunning);
            status.put("pendingResultsCount", pendingResultsCount);
        } catch (JSONException ignored) {
            // ignore
        }
        return status;
    }

    public static JSONObject consumeCompletedResults(
        Context context,
        int maxGames,
        boolean autoDelete
    ) throws JSONException {
        Context appContext = context.getApplicationContext();
        int safeLimit = Math.max(1, Math.min(100, maxGames));

        JSONArray resultsArray = new JSONArray();
        int remainingAfter = 0;

        synchronized (FILE_IO_LOCK) {
            File resultsDir = getResultsDir(appContext);
            File[] allJsonFiles = resultsDir.listFiles(
                (dir, name) -> name != null && name.endsWith(".json") && !name.endsWith(".tmp")
            );

            if (allJsonFiles != null && allJsonFiles.length > 0) {
                Arrays.sort(allJsonFiles, Comparator.comparingLong(File::lastModified));
                int takeCount = Math.min(safeLimit, allJsonFiles.length);

                for (int i = 0; i < takeCount; i++) {
                    File f = allJsonFiles[i];
                    try {
                        String rawText = readFileUtf8(f);
                        JSONObject parsed = new JSONObject(rawText);
                        parsed.put("fileName", f.getName());
                        resultsArray.put(parsed);
                        if (autoDelete) {
                            //noinspection ResultOfMethodCallIgnored
                            f.delete();
                        }
                    } catch (Exception corrupted) {
                        // Delete unreadable corrupted file so queue can never jam
                        //noinspection ResultOfMethodCallIgnored
                        f.delete();
                    }
                }
                remainingAfter = Math.max(0, allJsonFiles.length - takeCount);
            }
        }

        JSONObject response = new JSONObject();
        response.put("results", resultsArray);
        response.put("hasMore", remainingAfter > 0);
        response.put("remainingCount", remainingAfter);
        return response;
    }

    public static int deleteConsumedResultFiles(Context context, List<String> fileNames) {
        if (fileNames == null || fileNames.isEmpty()) {
            return 0;
        }
        Context appContext = context.getApplicationContext();
        int deleted = 0;
        synchronized (FILE_IO_LOCK) {
            File resultsDir = getResultsDir(appContext);
            for (String rawName : fileNames) {
                if (rawName == null || rawName.isEmpty()) {
                    continue;
                }
                if (rawName.contains("/") || rawName.contains("\\") || rawName.contains("..")) {
                    continue;
                }
                String targetName = rawName.endsWith(".json") ? rawName : fileNameForGameId(rawName);
                File f = new File(resultsDir, targetName);
                if (f.exists() && f.delete()) {
                    deleted++;
                }
            }
        }
        return deleted;
    }

    public static void clearAllResultFiles(Context context) {
        synchronized (FILE_IO_LOCK) {
            File resultsDir = getResultsDir(context.getApplicationContext());
            File[] files = resultsDir.listFiles();
            if (files != null) {
                for (File f : files) {
                    //noinspection ResultOfMethodCallIgnored
                    f.delete();
                }
            }
        }
    }

    private static int countPendingResultFiles(Context context) {
        synchronized (FILE_IO_LOCK) {
            File resultsDir = getResultsDir(context);
            File[] files = resultsDir.listFiles(
                (dir, name) -> name != null && name.endsWith(".json") && !name.endsWith(".tmp")
            );
            return files != null ? files.length : 0;
        }
    }

    // =========================================================================
    // Legacy WebView Fallback Notification Methods
    // =========================================================================

    public static void startAnalysis(Context context, int total, String title, String body) {
        if (context == null || nativeBatchRunning) {
            return;
        }
        Context appContext = context.getApplicationContext();
        ensureChannels(appContext);

        latestCurrent = 0;
        latestTotal = Math.max(1, total);
        latestTitle = (title != null && !title.isEmpty()) ? title : "ChessMind";
        latestBody = body != null ? body : "";
        legacyRunning = true;

        Intent intent = new Intent(appContext, AnalysisForegroundService.class);
        intent.setAction(ACTION_START);
        try {
            ContextCompat.startForegroundService(appContext, intent);
        } catch (Exception ignored) {
            legacyRunning = false;
        }
    }

    public static void updateProgress(
        Context context,
        int current,
        int total,
        String title,
        String body
    ) {
        if (context == null || nativeBatchRunning || !legacyRunning) {
            return;
        }
        Context appContext = context.getApplicationContext();
        int safeTotal = Math.max(1, total);
        int safeCurrent = Math.max(0, Math.min(safeTotal, current));

        latestTotal = safeTotal;
        latestCurrent = safeCurrent;
        if (title != null && !title.isEmpty()) {
            latestTitle = title;
        }
        if (body != null) {
            latestBody = body;
        }

        AnalysisForegroundService instance = activeInstance;
        if (instance != null) {
            instance.acquireWakeLock();
        }

        postProgressNotificationIfPermitted(
            appContext,
            latestCurrent,
            latestTotal,
            latestTitle,
            latestBody
        );
    }

    public static void refreshActiveNotification(Context context) {
        if (context == null || !isRunning()) {
            return;
        }
        Context appContext = context.getApplicationContext();
        postProgressNotificationIfPermitted(
            appContext,
            latestCurrent,
            latestTotal,
            latestTitle,
            latestBody
        );
    }

    public static void completeAnalysis(Context context, String title, String body) {
        if (context == null) {
            return;
        }
        // If native batch mode is active or just completed, Java posts its own completion notification
        if (nativeBatchRunning) {
            return;
        }
        Context appContext = context.getApplicationContext();
        stopAnalysis(appContext, false);
        postCompletionNotificationIfPermitted(appContext, title, body);
    }

    public static void stopAnalysis(Context context) {
        stopAnalysis(context, true);
    }

    public static void stopAnalysis(Context context, boolean clearNativeFiles) {
        boolean wasNativeRunning = nativeBatchRunning;
        legacyRunning = false;
        nativeBatchRunning = false;
        nativeBatchPaused = false;
        activeWorkerStates = new ArrayList<>();

        cancelActiveNativeEngineInternal();

        AnalysisForegroundService instance = activeInstance;
        if (instance != null) {
            instance.releaseWakeLock();
        }
        if (context == null) {
            return;
        }
        Context appContext = context.getApplicationContext();

        if (wasNativeRunning || clearNativeFiles) {
            try {
                JSONObject prevStatus = readRawStatusFile(appContext);
                if (prevStatus != null) {
                    String st = prevStatus.optString("state", "");
                    if ("running".equals(st) || "paused".equals(st)) {
                        prevStatus.put("state", "cancelled");
                        prevStatus.put("updatedAtMs", System.currentTimeMillis());
                        attachWorkersSummaryToStatus(prevStatus, new ArrayList<>());
                        writeStatusAtomically(appContext, prevStatus);
                        emitFinishedToListener(prevStatus);
                    }
                }
            } catch (Exception ignored) {
                // ignore
            }
        }

        if (clearNativeFiles) {
            cleanupActiveJobFiles(appContext);
            clearAllResultFiles(appContext);
        }

        NotificationManager manager = appContext.getSystemService(NotificationManager.class);
        if (manager != null) {
            manager.cancel(PROGRESS_NOTIFICATION_ID);
        }
        try {
            appContext.stopService(new Intent(appContext, AnalysisForegroundService.class));
        } catch (Exception ignored) {
            // Service may already be stopped
        }
    }

    private static void registerActiveEngine(NativeStockfishEngine engine) {
        if (engine == null) {
            return;
        }
        synchronized (ACTIVE_ENGINES_LOCK) {
            ACTIVE_NATIVE_ENGINES.add(engine);
        }
    }

    private static void unregisterActiveEngine(NativeStockfishEngine engine) {
        if (engine == null) {
            return;
        }
        synchronized (ACTIVE_ENGINES_LOCK) {
            ACTIVE_NATIVE_ENGINES.remove(engine);
        }
    }

    private static void stopAllActiveNativeEnginesOnly() {
        synchronized (PAUSE_LOCK) {
            PAUSE_LOCK.notifyAll();
        }
        List<NativeStockfishEngine> toStop;
        synchronized (ACTIVE_ENGINES_LOCK) {
            toStop = new ArrayList<>(ACTIVE_NATIVE_ENGINES);
            ACTIVE_NATIVE_ENGINES.clear();
        }
        for (NativeStockfishEngine engine : toStop) {
            try {
                engine.stopAndQuit();
            } catch (Exception ignored) {
                // ignore stop error during cancellation
            }
        }
    }

    private static void cancelActiveNativeEngineInternal() {
        RUN_GENERATION.incrementAndGet();
        nativeBatchPaused = false;
        stopAllActiveNativeEnginesOnly();
    }

    private static void cleanupActiveJobFiles(Context context) {
        synchronized (FILE_IO_LOCK) {
            File jobDir = getJobDir(context);
            //noinspection ResultOfMethodCallIgnored
            new File(jobDir, STAGING_JOB_FILE).delete();
            //noinspection ResultOfMethodCallIgnored
            new File(jobDir, ACTIVE_JOB_FILE).delete();
            //noinspection ResultOfMethodCallIgnored
            new File(jobDir, ACTIVE_META_FILE).delete();
        }
    }

    // =========================================================================
    // Android Service Lifecycle
    // =========================================================================

    @Override
    public void onCreate() {
        super.onCreate();
        activeInstance = this;
        ensureChannels(this);
        batchExecutor = Executors.newSingleThreadExecutor(r -> {
            Thread t = new Thread(r, "ChessMind-NativeBatchQueue");
            t.setPriority(Thread.NORM_PRIORITY);
            return t;
        });
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_STOP.equals(action)) {
            stopAnalysis(getApplicationContext(), false);
            releaseWakeLock();
            stopForeground(STOP_FOREGROUND_REMOVE);
            stopSelf();
            return START_NOT_STICKY;
        }

        Notification notification = buildProgressNotification(
            this,
            latestCurrent,
            latestTotal,
            latestTitle,
            latestBody
        );

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                PROGRESS_NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
            );
        } else {
            startForeground(PROGRESS_NOTIFICATION_ID, notification);
        }

        if (!isRunning()) {
            releaseWakeLock();
            stopForeground(STOP_FOREGROUND_REMOVE);
            stopSelf();
            return START_NOT_STICKY;
        }

        acquireWakeLock();

        if (ACTION_START_NATIVE_BATCH.equals(action)) {
            final long generation = RUN_GENERATION.incrementAndGet();
            if (batchExecutor == null || batchExecutor.isShutdown()) {
                batchExecutor = Executors.newSingleThreadExecutor();
            }
            batchExecutor.execute(() -> executeNativeBatchLoop(generation));
        }

        return START_NOT_STICKY;
    }

    private void executeNativeBatchLoop(final long myGeneration) {
        final Context appContext = getApplicationContext();
        final AtomicBoolean cancelled = new AtomicBoolean(false);
        final AtomicReference<Exception> fatalError = new AtomicReference<>(null);
        final AtomicInteger completedNative = new AtomicInteger(0);
        final AtomicLong lastProgressEmitMs = new AtomicLong(0L);
        final AtomicReference<String> primaryEngineId = new AtomicReference<>("Stockfish ARM64");
        final Object statusPublishLock = new Object();
        final Object readerLock = new Object();
        final long startRealtimeMs = SystemClock.elapsedRealtime();
        final long startWallMs = System.currentTimeMillis();

        String jobId = "";
        int depth = 14;
        int totalGames = 0;
        int completedOffset = 0;
        int overallTotal = 0;
        int configuredWorkers = 2;
        int effectiveWorkers = 1;
        int threadsPerWorker = NativeStockfishEngine.computeSafeThreadsForWorkers(1);
        int hashMbPerWorker = NativeStockfishEngine.computeSafeHashMbForWorkers(1);
        boolean usePositionCache = false;
        boolean isAr = true;
        List<WorkerState> workerStates = new ArrayList<>();
        ExecutorService workerPool = null;

        try {
            acquireWakeLock();

            File stockfishBin = NativeStockfishEngine.resolveStockfishBinary(appContext);
            if (stockfishBin == null) {
                throw new IOException("libstockfish.so not found or not executable in nativeLibraryDir");
            }

            File jobDir = getJobDir(appContext);
            File metaFile = new File(jobDir, ACTIVE_META_FILE);
            File activeJobFile = new File(jobDir, ACTIVE_JOB_FILE);

            if (!metaFile.exists() || !activeJobFile.exists()) {
                throw new IOException("Active native batch job files are missing");
            }

            JSONObject meta = new JSONObject(readFileUtf8(metaFile));
            jobId = meta.optString("jobId", "job_" + startWallMs);
            depth = Math.max(8, Math.min(24, meta.optInt("depth", 14)));
            totalGames = Math.max(1, meta.optInt("totalGames", 1));
            completedOffset = Math.max(0, meta.optInt("completedOffset", 0));
            overallTotal = Math.max(
                totalGames + completedOffset,
                meta.optInt("overallTotal", totalGames + completedOffset)
            );
            configuredWorkers = NativeStockfishEngine.clampWorkerCount(meta.optInt("workerCount", 2));
            effectiveWorkers = Math.max(1, Math.min(configuredWorkers, totalGames));
            threadsPerWorker = NativeStockfishEngine.computeSafeThreadsForWorkers(effectiveWorkers);
            hashMbPerWorker = NativeStockfishEngine.computeSafeHashMbForWorkers(effectiveWorkers);
            usePositionCache = meta.optBoolean("usePositionCache", false);
            isAr = !"en".equalsIgnoreCase(meta.optString("language", "ar"));

            workerStates = new ArrayList<>(effectiveWorkers);
            for (int i = 1; i <= effectiveWorkers; i++) {
                workerStates.add(new WorkerState(i));
            }
            activeWorkerStates = workerStates;

            final String finalJobId = jobId;
            final int finalDepth = depth;
            final int finalTotalGames = totalGames;
            final int finalCompletedOffset = completedOffset;
            final int finalOverallTotal = overallTotal;
            final int finalConfiguredWorkers = configuredWorkers;
            final int finalThreadsPerWorker = threadsPerWorker;
            final int finalHashMbPerWorker = hashMbPerWorker;
            final boolean finalUseCache = usePositionCache;
            final boolean finalIsAr = isAr;
            final List<WorkerState> finalWorkerStates = workerStates;
            final File resultsDir = getResultsDir(appContext);

            try (
                BufferedReader jobReader = new BufferedReader(
                    new InputStreamReader(new FileInputStream(activeJobFile), StandardCharsets.UTF_8)
                )
            ) {
                workerPool = Executors.newFixedThreadPool(effectiveWorkers, r -> {
                    Thread t = new Thread(r, "ChessMind-NativeWorker");
                    t.setPriority(Thread.NORM_PRIORITY);
                    return t;
                });

                List<Future<?>> futures = new ArrayList<>(effectiveWorkers);
                for (int wIdx = 0; wIdx < effectiveWorkers; wIdx++) {
                    final WorkerState ws = finalWorkerStates.get(wIdx);
                    final int workerId = ws.workerId;

                    futures.add(workerPool.submit(() -> {
                        NativeStockfishEngine engine = null;
                        try {
                            if (isJobCancelled(myGeneration) || fatalError.get() != null) {
                                cancelled.set(isJobCancelled(myGeneration));
                                return;
                            }

                            ws.state = "booting";
                            engine = new NativeStockfishEngine(
                                stockfishBin,
                                appContext.getFilesDir(),
                                finalUseCache,
                                finalThreadsPerWorker,
                                finalHashMbPerWorker,
                                workerId
                            );
                            registerActiveEngine(engine);

                            if (isJobCancelled(myGeneration) || fatalError.get() != null) {
                                cancelled.set(isJobCancelled(myGeneration));
                                return;
                            }

                            engine.boot();
                            ws.engineId = engine.getEngineId();
                            primaryEngineId.compareAndSet("Stockfish ARM64", engine.getEngineId());
                            ws.state = nativeBatchPaused ? "paused" : "idle";

                            final NativeStockfishEngine runningEngine = engine;
                            while (true) {
                                if (isJobCancelled(myGeneration) || fatalError.get() != null) {
                                    if (isJobCancelled(myGeneration)) {
                                        cancelled.set(true);
                                    }
                                    break;
                                }

                                waitIfPaused(myGeneration);
                                if (isJobCancelled(myGeneration) || fatalError.get() != null) {
                                    if (isJobCancelled(myGeneration)) {
                                        cancelled.set(true);
                                    }
                                    break;
                                }

                                String line;
                                synchronized (readerLock) {
                                    line = jobReader.readLine();
                                }
                                if (line == null) {
                                    break;
                                }
                                String trimmed = line.trim();
                                if (trimmed.isEmpty()) {
                                    continue;
                                }

                                acquireWakeLock();

                                JSONObject gameSpec = new JSONObject(trimmed);
                                String gameId = gameSpec.optString("gameId", "");
                                if (gameId.isEmpty()) {
                                    continue;
                                }

                                String resultFileName = fileNameForGameId(gameId);
                                File targetResultFile = new File(resultsDir, resultFileName);
                                if (targetResultFile.exists() && targetResultFile.length() > 2L) {
                                    completedNative.incrementAndGet();
                                    continue;
                                }

                                int totalPliesForGame = 0;
                                JSONArray pliesArr = gameSpec.optJSONArray("plies");
                                if (pliesArr != null) {
                                    totalPliesForGame = pliesArr.length();
                                }

                                ws.state = nativeBatchPaused ? "paused" : "analyzing";
                                ws.gameId = gameId;
                                ws.ply = 0;
                                ws.totalPlies = totalPliesForGame;

                                synchronized (statusPublishLock) {
                                    int doneNow = completedNative.get();
                                    JSONObject gameStartStatus = buildMultiWorkerStatusJson(
                                        finalJobId,
                                        nativeBatchPaused ? "paused" : "running",
                                        doneNow,
                                        finalTotalGames,
                                        finalCompletedOffset + doneNow,
                                        finalOverallTotal,
                                        finalDepth,
                                        finalConfiguredWorkers,
                                        finalThreadsPerWorker,
                                        finalHashMbPerWorker,
                                        primaryEngineId.get(),
                                        finalWorkerStates,
                                        startWallMs,
                                        SystemClock.elapsedRealtime() - startRealtimeMs,
                                        finalIsAr ? "ar" : "en",
                                        ""
                                    );
                                    writeStatusAtomically(appContext, gameStartStatus);
                                    emitProgressToListener(gameStartStatus);
                                }

                                JSONArray plyEvals = runningEngine.evaluateGameTwoPass(
                                    gameSpec,
                                    finalDepth,
                                    () -> isJobCancelled(myGeneration) || fatalError.get() != null,
                                    () -> waitIfPaused(myGeneration),
                                    (ply, totalPlies, lastNps, hits, misses) -> {
                                        ws.ply = ply;
                                        ws.totalPlies = totalPlies;
                                        ws.nps = lastNps;
                                        ws.cacheHits = hits;
                                        ws.cacheMisses = misses;
                                        ws.state = nativeBatchPaused ? "paused" : "analyzing";
                                        if (ply % 8 == 0) {
                                            acquireWakeLock();
                                        }
                                        long nowMs = SystemClock.elapsedRealtime();
                                        long prevEmit = lastProgressEmitMs.get();
                                        if (
                                            (nowMs - prevEmit >= 250L || ply == totalPlies) &&
                                            lastProgressEmitMs.compareAndSet(prevEmit, nowMs)
                                        ) {
                                            try {
                                                synchronized (statusPublishLock) {
                                                    int doneNow = completedNative.get();
                                                    JSONObject live = buildMultiWorkerStatusJson(
                                                        finalJobId,
                                                        nativeBatchPaused ? "paused" : "running",
                                                        doneNow,
                                                        finalTotalGames,
                                                        finalCompletedOffset + doneNow,
                                                        finalOverallTotal,
                                                        finalDepth,
                                                        finalConfiguredWorkers,
                                                        finalThreadsPerWorker,
                                                        finalHashMbPerWorker,
                                                        primaryEngineId.get(),
                                                        finalWorkerStates,
                                                        startWallMs,
                                                        nowMs - startRealtimeMs,
                                                        finalIsAr ? "ar" : "en",
                                                        ""
                                                    );
                                                    emitProgressToListener(live);
                                                }
                                            } catch (JSONException ignored) {
                                                // ignore telemetry error
                                            }
                                        }
                                    }
                                );

                                if (isJobCancelled(myGeneration) || fatalError.get() != null) {
                                    if (isJobCancelled(myGeneration)) {
                                        cancelled.set(true);
                                    }
                                    break;
                                }

                                JSONObject gameResultObj = new JSONObject();
                                gameResultObj.put("jobId", finalJobId);
                                gameResultObj.put("gameId", gameId);
                                gameResultObj.put("fileName", resultFileName);
                                gameResultObj.put("depth", finalDepth);
                                gameResultObj.put("engineId", runningEngine.getEngineId());
                                gameResultObj.put("completedAtMs", System.currentTimeMillis());
                                gameResultObj.put("plyEvals", plyEvals);

                                synchronized (FILE_IO_LOCK) {
                                    writeJsonAtomically(targetResultFile, gameResultObj);
                                }

                                ws.ply = totalPliesForGame;
                                ws.totalPlies = totalPliesForGame;
                                ws.nps = runningEngine.getLastNps();
                                ws.cacheHits = runningEngine.getCacheHits();
                                ws.cacheMisses = runningEngine.getCacheMisses();

                                int completedNow = completedNative.incrementAndGet();
                                int overallDone = finalCompletedOffset + completedNow;
                                long elapsedNow = SystemClock.elapsedRealtime() - startRealtimeMs;

                                synchronized (statusPublishLock) {
                                    JSONObject afterGameStatus = buildMultiWorkerStatusJson(
                                        finalJobId,
                                        nativeBatchPaused ? "paused" : "running",
                                        completedNow,
                                        finalTotalGames,
                                        overallDone,
                                        finalOverallTotal,
                                        finalDepth,
                                        finalConfiguredWorkers,
                                        finalThreadsPerWorker,
                                        finalHashMbPerWorker,
                                        primaryEngineId.get(),
                                        finalWorkerStates,
                                        startWallMs,
                                        elapsedNow,
                                        finalIsAr ? "ar" : "en",
                                        ""
                                    );
                                    writeStatusAtomically(appContext, afterGameStatus);

                                    latestCurrent = overallDone;
                                    latestTotal = finalOverallTotal;
                                    latestTitle = formatProgressTitle(finalIsAr, overallDone, finalOverallTotal);
                                    latestBody = formatProgressBody(
                                        finalIsAr,
                                        overallDone,
                                        finalOverallTotal,
                                        finalDepth,
                                        nativeBatchPaused
                                    );
                                    postProgressNotificationIfPermitted(
                                        appContext,
                                        latestCurrent,
                                        latestTotal,
                                        latestTitle,
                                        latestBody
                                    );

                                    JSONObject gameDoneEvent = new JSONObject();
                                    gameDoneEvent.put("jobId", finalJobId);
                                    gameDoneEvent.put("gameId", gameId);
                                    gameDoneEvent.put("completedCount", completedNow);
                                    gameDoneEvent.put("totalCount", finalTotalGames);
                                    gameDoneEvent.put("overallCompleted", overallDone);
                                    gameDoneEvent.put("overallTotal", finalOverallTotal);
                                    gameDoneEvent.put("engineId", runningEngine.getEngineId());
                                    gameDoneEvent.put("elapsedMs", elapsedNow);
                                    emitGameCompletedToListener(gameDoneEvent);
                                    emitProgressToListener(afterGameStatus);
                                }
                            }
                            ws.state = fatalError.get() != null ? "error" : "done";
                            ws.gameId = "";
                            ws.ply = 0;
                            ws.totalPlies = 0;
                            ws.nps = 0L;
                        } catch (Exception workerErr) {
                            ws.state = isJobCancelled(myGeneration) ? "done" : "error";
                            ws.gameId = "";
                            ws.ply = 0;
                            ws.totalPlies = 0;
                            ws.nps = 0L;
                            if (!isJobCancelled(myGeneration)) {
                                if (fatalError.compareAndSet(null, workerErr)) {
                                    stopAllActiveNativeEnginesOnly();
                                }
                            }
                        } finally {
                            if (engine != null) {
                                unregisterActiveEngine(engine);
                                engine.stopAndQuit();
                            }
                        }
                    }));
                }

                for (Future<?> f : futures) {
                    try {
                        f.get();
                    } catch (Exception waitErr) {
                        if (!isJobCancelled(myGeneration)) {
                            fatalError.compareAndSet(null, waitErr);
                        }
                    }
                }
            }

            Exception err = fatalError.get();
            if (err != null) {
                throw err;
            }

            if (!cancelled.get() && !isJobCancelled(myGeneration)) {
                int completedNow = completedNative.get();
                int overallDone = completedOffset + completedNow;
                long totalElapsedMs = SystemClock.elapsedRealtime() - startRealtimeMs;

                for (WorkerState ws : workerStates) {
                    ws.state = "done";
                    ws.gameId = "";
                    ws.ply = 0;
                    ws.totalPlies = 0;
                    ws.nps = 0L;
                }

                JSONObject completedStatus = buildMultiWorkerStatusJson(
                    jobId,
                    "completed",
                    completedNow,
                    totalGames,
                    overallDone,
                    overallTotal,
                    depth,
                    configuredWorkers,
                    threadsPerWorker,
                    hashMbPerWorker,
                    primaryEngineId.get(),
                    workerStates,
                    startWallMs,
                    totalElapsedMs,
                    isAr ? "ar" : "en",
                    ""
                );
                writeStatusAtomically(appContext, completedStatus);
                cleanupActiveJobFiles(appContext);

                if (myGeneration == RUN_GENERATION.get()) {
                    nativeBatchRunning = false;
                    nativeBatchPaused = false;
                    releaseWakeLock();
                    NotificationManager manager = appContext.getSystemService(NotificationManager.class);
                    if (manager != null) {
                        manager.cancel(PROGRESS_NOTIFICATION_ID);
                    }
                    try {
                        stopForeground(STOP_FOREGROUND_REMOVE);
                    } catch (Exception ignored) {
                        // ignore
                    }

                    String doneTitle = isAr
                        ? "ChessMind — اكتمل تحليل المباريات"
                        : "ChessMind — Analysis Complete";
                    String doneBody = isAr
                        ? "اكتمل تحليل " + overallDone + (overallDone >= 3 && overallDone <= 10 ? " مباريات" : " مباراة") +
                          " بمحرك Stockfish (عمق " + depth + ") في " +
                          String.format(java.util.Locale.US, "%.1f", totalElapsedMs / 1000.0) + " ثانية."
                        : "Completed analyzing " + overallDone + (overallDone == 1 ? " game" : " games") +
                          " with Stockfish (Depth " + depth + ") in " +
                          String.format(java.util.Locale.US, "%.1f", totalElapsedMs / 1000.0) + "s.";
                    postCompletionNotificationIfPermitted(appContext, doneTitle, doneBody);
                    emitFinishedToListener(completedStatus);
                    stopSelf();
                }
            }
        } catch (Exception e) {
            if (!isJobCancelled(myGeneration) || fatalError.get() != null) {
                try {
                    int completedNow = completedNative.get();
                    int overallDone = completedOffset + completedNow;
                    long totalElapsedMs = SystemClock.elapsedRealtime() - startRealtimeMs;
                    JSONObject errStatus = buildMultiWorkerStatusJson(
                        jobId,
                        "error",
                        completedNow,
                        Math.max(1, totalGames),
                        overallDone,
                        Math.max(1, overallTotal),
                        depth,
                        configuredWorkers,
                        threadsPerWorker,
                        hashMbPerWorker,
                        primaryEngineId.get(),
                        workerStates,
                        startWallMs,
                        totalElapsedMs,
                        isAr ? "ar" : "en",
                        e.getMessage() != null ? e.getMessage() : "Native batch execution error"
                    );
                    writeStatusAtomically(appContext, errStatus);
                    emitFinishedToListener(errStatus);
                } catch (Exception ignored) {
                    // ignore
                }
            }
        } finally {
            if (workerPool != null) {
                workerPool.shutdownNow();
                try {
                    workerPool.awaitTermination(1500L, TimeUnit.MILLISECONDS);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                }
            }
            if (myGeneration == RUN_GENERATION.get()) {
                nativeBatchRunning = false;
                nativeBatchPaused = false;
                activeWorkerStates = new ArrayList<>();
                releaseWakeLock();
                try {
                    stopForeground(STOP_FOREGROUND_REMOVE);
                } catch (Exception ignored) {
                    // ignore
                }
                stopSelf();
            }
        }
    }

    private boolean isJobCancelled(long myGeneration) {
        return !nativeBatchRunning || myGeneration != RUN_GENERATION.get();
    }

    private void waitIfPaused(long myGeneration) {
        if (!nativeBatchPaused || isJobCancelled(myGeneration)) {
            return;
        }
        synchronized (PAUSE_LOCK) {
            while (nativeBatchPaused && !isJobCancelled(myGeneration)) {
                try {
                    PAUSE_LOCK.wait(250L);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }
        }
        if (!isJobCancelled(myGeneration)) {
            acquireWakeLock();
        }
    }

    @Override
    public void onTimeout(int startId, int fgsType) {
        legacyRunning = false;
        nativeBatchRunning = false;
        nativeBatchPaused = false;
        cancelActiveNativeEngineInternal();
        releaseWakeLock();
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf(startId);
    }

    @Override
    public void onDestroy() {
        legacyRunning = false;
        nativeBatchRunning = false;
        nativeBatchPaused = false;
        cancelActiveNativeEngineInternal();
        if (activeInstance == this) {
            activeInstance = null;
        }
        if (batchExecutor != null) {
            batchExecutor.shutdownNow();
            batchExecutor = null;
        }
        releaseWakeLock();
        try {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } catch (Exception ignored) {
            // Ignore if already removed from foreground
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    // =========================================================================
    // WakeLock, Persistence & Notification Helpers
    // =========================================================================

    private synchronized void acquireWakeLock() {
        try {
            if (wakeLock == null) {
                PowerManager pm = getSystemService(PowerManager.class);
                if (pm != null) {
                    wakeLock = pm.newWakeLock(
                        PowerManager.PARTIAL_WAKE_LOCK,
                        "ChessMind::BatchAnalysisWakeLock"
                    );
                    wakeLock.setReferenceCounted(false);
                }
            }
            if (wakeLock != null && isRunning() && !nativeBatchPaused) {
                wakeLock.acquire(WAKE_LOCK_SAFETY_TIMEOUT_MS);
            }
        } catch (Exception ignored) {
            // Proceed safely even if wake lock acquisition is restricted by OEM policy
        }
    }

    private synchronized void releaseWakeLock() {
        try {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
        } catch (Exception ignored) {
            // Ignore double-release
        } finally {
            wakeLock = null;
        }
    }

    private static void attachWorkersSummaryToStatus(
        JSONObject obj,
        @Nullable List<WorkerState> workers
    ) throws JSONException {
        JSONArray workersArr = new JSONArray();
        int activeCount = 0;
        long totalNps = 0L;
        int totalCacheHits = 0;
        int totalCacheMisses = 0;
        String firstGameId = "";
        int firstPly = 0;
        int firstTotalPlies = 0;

        if (workers != null) {
            for (WorkerState ws : workers) {
                if (ws == null) {
                    continue;
                }
                workersArr.put(ws.toJson());
                String st = ws.state != null ? ws.state : "idle";
                if ("analyzing".equals(st) || "booting".equals(st)) {
                    activeCount++;
                }
                if ("analyzing".equals(st)) {
                    totalNps += Math.max(0L, ws.nps);
                }
                totalCacheHits += Math.max(0, ws.cacheHits);
                totalCacheMisses += Math.max(0, ws.cacheMisses);
                if (firstGameId.isEmpty() && ws.gameId != null && !ws.gameId.isEmpty()) {
                    firstGameId = ws.gameId;
                    firstPly = Math.max(0, ws.ply);
                    firstTotalPlies = Math.max(0, ws.totalPlies);
                }
            }
        }

        obj.put("activeWorkers", activeCount);
        obj.put("totalNps", totalNps);
        obj.put("lastNps", totalNps);
        obj.put("cacheHits", totalCacheHits);
        obj.put("cacheMisses", totalCacheMisses);
        obj.put("currentGameId", firstGameId);
        obj.put("currentPly", firstPly);
        obj.put("currentTotalPlies", firstTotalPlies);
        obj.put("workers", workersArr);
    }

    private static JSONObject buildMultiWorkerStatusJson(
        String jobId,
        String state,
        int completedCount,
        int totalCount,
        int overallCompleted,
        int overallTotal,
        int depth,
        int configuredWorkers,
        int threads,
        int hashMb,
        String engineId,
        @Nullable List<WorkerState> workers,
        long startedAtMs,
        long elapsedMs,
        String language,
        String errorMessage
    ) throws JSONException {
        JSONObject obj = new JSONObject();
        obj.put("jobId", jobId != null ? jobId : "");
        obj.put("state", state);
        obj.put("nativeEngineAvailable", true);
        obj.put("completedCount", completedCount);
        obj.put("totalCount", totalCount);
        obj.put("overallCompleted", overallCompleted);
        obj.put("overallTotal", overallTotal);
        obj.put("depth", depth);
        obj.put("configuredWorkers", configuredWorkers);
        obj.put("threads", threads);
        obj.put("hashMb", hashMb);
        obj.put("engineId", engineId != null && !engineId.isEmpty() ? engineId : "Stockfish ARM64");
        attachWorkersSummaryToStatus(obj, workers);
        obj.put("startedAtMs", startedAtMs);
        obj.put("updatedAtMs", System.currentTimeMillis());
        obj.put("elapsedMs", Math.max(0L, elapsedMs));
        obj.put("language", language != null ? language : "ar");
        obj.put("errorMessage", errorMessage != null ? errorMessage : "");
        return obj;
    }

    private static void writeStatusAtomically(Context context, JSONObject status) throws IOException {
        synchronized (FILE_IO_LOCK) {
            File statusFile = new File(getJobDir(context), STATUS_FILE);
            writeJsonAtomically(statusFile, status);
        }
    }

    private static JSONObject readRawStatusFile(Context context) {
        synchronized (FILE_IO_LOCK) {
            File statusFile = new File(getJobDir(context), STATUS_FILE);
            if (!statusFile.exists()) {
                return null;
            }
            try {
                return new JSONObject(readFileUtf8(statusFile));
            } catch (Exception e) {
                return null;
            }
        }
    }

    private static void writeJsonAtomically(File targetFile, JSONObject json) throws IOException {
        File parent = targetFile.getParentFile();
        if (parent != null && !parent.exists()) {
            //noinspection ResultOfMethodCallIgnored
            parent.mkdirs();
        }
        File tmpFile = new File(targetFile.getParentFile(), targetFile.getName() + ".tmp");
        byte[] bytes = json.toString().getBytes(StandardCharsets.UTF_8);
        try (FileOutputStream fos = new FileOutputStream(tmpFile, false)) {
            fos.write(bytes);
            fos.flush();
            fos.getFD().sync();
        }
        if (targetFile.exists() && !targetFile.delete()) {
            //noinspection ResultOfMethodCallIgnored
            tmpFile.delete();
            throw new IOException("Unable to replace target file: " + targetFile.getName());
        }
        if (!tmpFile.renameTo(targetFile)) {
            throw new IOException("Unable to finalize atomic write for: " + targetFile.getName());
        }
    }

    private static String readFileUtf8(File file) throws IOException {
        StringBuilder sb = new StringBuilder((int) Math.min(file.length(), 65536L));
        try (
            BufferedReader reader = new BufferedReader(
                new InputStreamReader(new FileInputStream(file), StandardCharsets.UTF_8)
            )
        ) {
            char[] buf = new char[4096];
            int read;
            while ((read = reader.read(buf)) != -1) {
                sb.append(buf, 0, read);
            }
        }
        return sb.toString();
    }

    private static void emitProgressToListener(JSONObject payload) {
        ServiceEventListener listener = eventListener;
        if (listener != null) {
            try {
                listener.onNativeProgress(payload);
            } catch (Exception ignored) {
                // ignore
            }
        }
    }

    private static void emitGameCompletedToListener(JSONObject payload) {
        ServiceEventListener listener = eventListener;
        if (listener != null) {
            try {
                listener.onNativeGameCompleted(payload);
            } catch (Exception ignored) {
                // ignore
            }
        }
    }

    private static void emitFinishedToListener(JSONObject payload) {
        ServiceEventListener listener = eventListener;
        if (listener != null) {
            try {
                listener.onNativeBatchFinished(payload);
            } catch (Exception ignored) {
                // ignore
            }
        }
    }

    private static String formatProgressTitle(boolean isAr, int completed, int total) {
        int safeTotal = Math.max(1, total);
        int safeDone = Math.max(0, Math.min(safeTotal, completed));
        return isAr
            ? "ChessMind — تحليل المباريات (" + safeDone + "/" + safeTotal + ")"
            : "ChessMind — Analyzing Games (" + safeDone + "/" + safeTotal + ")";
    }

    private static String formatProgressBody(
        boolean isAr,
        int completed,
        int total,
        int depth,
        boolean paused
    ) {
        int safeTotal = Math.max(1, total);
        int safeDone = Math.max(0, Math.min(safeTotal, completed));
        if (paused) {
            return isAr
                ? "التحليل متوقف مؤقتاً • تم إنجاز " + safeDone + " من " + safeTotal +
                  (safeTotal >= 3 && safeTotal <= 10 ? " مباريات" : " مباراة")
                : "Analysis paused • Completed " + safeDone + " of " + safeTotal +
                  (safeTotal == 1 ? " game" : " games");
        }
        return isAr
            ? "تم تحليل " + safeDone + " من " + safeTotal +
              (safeTotal >= 3 && safeTotal <= 10 ? " مباريات" : " مباراة") +
              " بمحرك Stockfish الأصلي (عمق " + depth + ")..."
            : "Analyzed " + safeDone + " of " + safeTotal +
              (safeTotal == 1 ? " game" : " games") +
              " with Native Stockfish (Depth " + depth + ")...";
    }

    private static void postProgressNotificationIfPermitted(
        Context context,
        int current,
        int total,
        String title,
        String body
    ) {
        if (!canPostNotifications(context) || !isRunning()) {
            return;
        }
        ensureChannels(context);
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager != null && isRunning()) {
            Notification notification = buildProgressNotification(
                context,
                current,
                total,
                title,
                body
            );
            manager.notify(PROGRESS_NOTIFICATION_ID, notification);
        }
    }

    private static void postCompletionNotificationIfPermitted(
        Context context,
        String title,
        String body
    ) {
        if (!canPostNotifications(context)) {
            return;
        }
        ensureChannels(context);
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) {
            return;
        }
        String safeTitle = (title != null && !title.isEmpty()) ? title : "ChessMind";
        String safeBody = body != null ? body : "";

        Notification completionNotification = new NotificationCompat.Builder(
            context,
            COMPLETE_CHANNEL_ID
        )
            .setSmallIcon(R.drawable.ic_stat_chessmind)
            .setContentTitle(safeTitle)
            .setContentText(safeBody)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(safeBody))
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setAutoCancel(true)
            .setOngoing(false)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setContentIntent(createLaunchPendingIntent(context))
            .build();

        manager.notify(COMPLETE_NOTIFICATION_ID, completionNotification);
    }

    private static boolean canPostNotifications(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return (
                ContextCompat.checkSelfPermission(
                    context,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED
            );
        }
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        return manager == null || manager.areNotificationsEnabled();
    }

    private static void ensureChannels(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) {
            return;
        }

        NotificationChannel progressChannel = new NotificationChannel(
            PROGRESS_CHANNEL_ID,
            "Batch Game Analysis Progress",
            NotificationManager.IMPORTANCE_LOW
        );
        progressChannel.setDescription("Live progress while ChessMind analyzes games in the background");
        progressChannel.setShowBadge(false);
        progressChannel.enableVibration(false);
        progressChannel.setSound(null, null);

        NotificationChannel completeChannel = new NotificationChannel(
            COMPLETE_CHANNEL_ID,
            "Batch Analysis Complete",
            NotificationManager.IMPORTANCE_DEFAULT
        );
        completeChannel.setDescription("Alerts when ChessMind finishes analyzing a batch of games");
        completeChannel.enableVibration(true);

        manager.createNotificationChannel(progressChannel);
        manager.createNotificationChannel(completeChannel);
    }

    private static Notification buildProgressNotification(
        Context context,
        int current,
        int total,
        String title,
        String body
    ) {
        int safeTotal = Math.max(1, total);
        int safeCurrent = Math.max(0, Math.min(safeTotal, current));
        String safeTitle = (title != null && !title.isEmpty()) ? title : "ChessMind";
        String safeBody = body != null ? body : "";

        Intent stopIntent = new Intent(context, AnalysisForegroundService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPendingIntent = PendingIntent.getService(
            context,
            1,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        String stopLabel = safeTitle.contains("تحليل") ? "إيقاف" : "Stop";

        return new NotificationCompat.Builder(context, PROGRESS_CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_chessmind)
            .setContentTitle(safeTitle)
            .setContentText(safeBody)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(safeBody))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setAutoCancel(false)
            .setProgress(safeTotal, safeCurrent, false)
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setContentIntent(createLaunchPendingIntent(context))
            .addAction(0, stopLabel, stopPendingIntent)
            .build();
    }

    private static PendingIntent createLaunchPendingIntent(Context context) {
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setAction(Intent.ACTION_MAIN);
        openIntent.addCategory(Intent.CATEGORY_LAUNCHER);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(context, 0, openIntent, flags);
    }
}
