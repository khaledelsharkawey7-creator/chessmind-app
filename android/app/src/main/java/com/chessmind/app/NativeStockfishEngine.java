package com.chessmind.app;

import android.content.Context;
import android.os.SystemClock;
import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.File;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.function.BooleanSupplier;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Self-contained native ARM64 Stockfish UCI process wrapper and two-pass game evaluator.
 * Runs completely inside Android's native process without any WebView dependency while
 * matching ChessMind's TypeScript Pass-1 + Pass-2 (MultiPV=2 Great Move) pipeline.
 */
public final class NativeStockfishEngine {

    public static final int MOBILE_HASH_MB = 32;
    public static final int MAX_NATIVE_WORKERS = 4;

    private static final String EOF_MARKER = "__CHESSMIND_UCI_EOF__";
    private static final long INIT_TIMEOUT_MS = 8000L;
    private static final long READY_BARRIER_TIMEOUT_MS = 5000L;
    private static final long PER_PLY_SAFETY_TIMEOUT_MS = 6500L;
    private static final long PASS2_MULTIPV_TIMEOUT_MS = 3200L;
    private static final long POST_STOP_HARD_RESOLVE_MS = 850L;
    private static final int PASS2_MAX_CANDIDATES_PER_GAME = 12;
    private static final int MAX_POSITION_CACHE_ENTRIES = 4096;

    private static final double LILA_INITIAL_WHITE_CP = 15.0;
    private static final double LILA_INITIAL_WHITE_WIN_PERCENT = cpToWinPercentage(LILA_INITIAL_WHITE_CP, null);

    private static final Pattern BOUND_PATTERN = Pattern.compile("\\b(upperbound|lowerbound)\\b");
    private static final Pattern MULTIPV_PATTERN = Pattern.compile("\\bmultipv\\s+(\\d+)");
    private static final Pattern DEPTH_PATTERN = Pattern.compile("\\bdepth\\s+(\\d+)");
    private static final Pattern SCORE_CP_PATTERN = Pattern.compile("\\bscore\\s+cp\\s+(-?\\d+)");
    private static final Pattern SCORE_MATE_PATTERN = Pattern.compile("\\bscore\\s+mate\\s+(-?\\d+)");
    private static final Pattern NPS_PATTERN = Pattern.compile("\\bnps\\s+(\\d+)");
    private static final Pattern UCI_MOVE_PATTERN = Pattern.compile("^[a-h][1-8][a-h][1-8][qrbn]?$");

    public interface GamePlyProgressCallback {
        void onPlyProgress(int ply, int totalPlies, long lastNps, int cacheHits, int cacheMisses);
    }

    public static final class EvalResult {
        public final String bestMoveUci;
        public final Integer cp;
        public final Integer mate;
        public final List<String> pvLineUci;
        public final Integer secondBestCp;
        public final Integer secondBestMate;
        public final String secondBestMoveUci;
        public final List<String> alternativeGoodMovesUci;

        public EvalResult(
            String bestMoveUci,
            Integer cp,
            Integer mate,
            List<String> pvLineUci,
            Integer secondBestCp,
            Integer secondBestMate,
            String secondBestMoveUci,
            List<String> alternativeGoodMovesUci
        ) {
            this.bestMoveUci = bestMoveUci != null ? bestMoveUci : "";
            this.cp = cp;
            this.mate = mate;
            this.pvLineUci = pvLineUci != null ? pvLineUci : Collections.emptyList();
            this.secondBestCp = secondBestCp;
            this.secondBestMate = secondBestMate;
            this.secondBestMoveUci = secondBestMoveUci;
            this.alternativeGoodMovesUci = alternativeGoodMovesUci != null
                ? alternativeGoodMovesUci
                : Collections.emptyList();
        }
    }

    private static final class PvEntry {
        final Integer cp;
        final Integer mate;
        final List<String> pv;
        final int depth;

        PvEntry(Integer cp, Integer mate, List<String> pv, int depth) {
            this.cp = cp;
            this.mate = mate;
            this.pv = pv;
            this.depth = depth;
        }
    }

    private static final class PlyRecord {
        Integer cp;
        Integer mate;
        String bestMoveUci;
        Integer bestEvalCp;
        Integer bestEvalMate;
        List<String> variationUci;
        List<String> replyVariationUci;
        Integer secondBestCp;
        Integer secondBestMate;
        String secondBestMoveUci;
        List<String> alternativeGoodMovesUci;

        JSONObject toJson() throws JSONException {
            JSONObject obj = new JSONObject();
            if (cp != null) obj.put("cp", cp.intValue());
            if (mate != null) obj.put("mate", mate.intValue());
            if (bestMoveUci != null && !bestMoveUci.isEmpty()) obj.put("bestMoveUci", bestMoveUci);
            if (bestEvalCp != null) obj.put("bestEvalCp", bestEvalCp.intValue());
            if (bestEvalMate != null) obj.put("bestEvalMate", bestEvalMate.intValue());
            if (variationUci != null && !variationUci.isEmpty()) {
                obj.put("variationUci", toJsonArray(sliceMax(variationUci, 6)));
            }
            if (replyVariationUci != null && !replyVariationUci.isEmpty()) {
                obj.put("replyVariationUci", toJsonArray(sliceMax(replyVariationUci, 6)));
            }
            if (secondBestCp != null) obj.put("secondBestCp", secondBestCp.intValue());
            if (secondBestMate != null) obj.put("secondBestMate", secondBestMate.intValue());
            if (secondBestMoveUci != null && !secondBestMoveUci.isEmpty()) {
                obj.put("secondBestMoveUci", secondBestMoveUci);
            }
            if (alternativeGoodMovesUci != null && !alternativeGoodMovesUci.isEmpty()) {
                obj.put("alternativeGoodMovesUci", toJsonArray(alternativeGoodMovesUci));
            }
            return obj;
        }
    }

    private static final class PlyInput {
        final String playedUci;
        final String moverColor; // "w" or "b"
        final String fenAfter;
        final int legalMoveCountBefore;
        final int legalMoveCountAfter;
        final boolean isGameOverAfter;
        final boolean isCheckmateAfter;
        final boolean matchesBookPrefix;
        final boolean pass2StaticEligible;

        PlyInput(
            String playedUci,
            String moverColor,
            String fenAfter,
            int legalMoveCountBefore,
            int legalMoveCountAfter,
            boolean isGameOverAfter,
            boolean isCheckmateAfter,
            boolean matchesBookPrefix,
            boolean pass2StaticEligible
        ) {
            this.playedUci = playedUci != null ? playedUci : "";
            this.moverColor = moverColor != null ? moverColor : "w";
            this.fenAfter = fenAfter != null ? fenAfter : "";
            this.legalMoveCountBefore = legalMoveCountBefore;
            this.legalMoveCountAfter = legalMoveCountAfter;
            this.isGameOverAfter = isGameOverAfter;
            this.isCheckmateAfter = isCheckmateAfter;
            this.matchesBookPrefix = matchesBookPrefix;
            this.pass2StaticEligible = pass2StaticEligible;
        }
    }

    private final File binaryFile;
    private final File workDir;
    private final int threads;
    private final int hashMb;
    private final int workerId;
    private final boolean usePositionCache;
    private final Map<String, EvalResult> positionCache;

    private volatile Process process;
    private BufferedWriter stdin;
    private LinkedBlockingQueue<String> stdoutQueue;
    private Thread readerThread;
    private volatile boolean shutDown = false;
    private boolean isSearching = false;
    private int configuredMultiPv = 1;
    private volatile String engineId = "Stockfish ARM64";
    private volatile long lastNps = 0L;
    private int cacheHits = 0;
    private int cacheMisses = 0;

    public NativeStockfishEngine(File binaryFile, File workDir, boolean usePositionCache) {
        this(
            binaryFile,
            workDir,
            usePositionCache,
            computeSafeThreadsForWorkers(1),
            computeSafeHashMbForWorkers(1),
            1
        );
    }

    public NativeStockfishEngine(
        File binaryFile,
        File workDir,
        boolean usePositionCache,
        int threads,
        int hashMb,
        int workerId
    ) {
        this.binaryFile = binaryFile;
        this.workDir = workDir;
        this.threads = Math.max(1, Math.min(2, threads));
        this.hashMb = Math.max(8, Math.min(MOBILE_HASH_MB, hashMb));
        this.workerId = Math.max(1, workerId);
        this.usePositionCache = usePositionCache;
        this.positionCache = new LinkedHashMap<String, EvalResult>(256, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, EvalResult> eldest) {
                return size() > MAX_POSITION_CACHE_ENTRIES;
            }
        };
    }

    public static int clampWorkerCount(int requested) {
        return Math.max(1, Math.min(MAX_NATIVE_WORKERS, requested));
    }

    public static int computeSafeThreads() {
        return computeSafeThreadsForWorkers(1);
    }

    public static int computeSafeThreadsForWorkers(int workerCount) {
        int safeWorkers = clampWorkerCount(workerCount);
        int cores = Math.max(1, Runtime.getRuntime().availableProcessors());
        return Math.max(1, Math.min(2, cores / safeWorkers));
    }

    public static int computeSafeHashMbForWorkers(int workerCount) {
        int safeWorkers = clampWorkerCount(workerCount);
        if (safeWorkers <= 1) {
            return MOBILE_HASH_MB;
        }
        if (safeWorkers == 2) {
            return 24;
        }
        return 16;
    }

    public static File resolveStockfishBinary(Context context) {
        if (context == null) {
            return null;
        }
        String nativeDir = context.getApplicationInfo().nativeLibraryDir;
        if (nativeDir == null || nativeDir.isEmpty()) {
            return null;
        }
        File bin = new File(nativeDir, "libstockfish.so");
        if (!bin.exists() || !bin.isFile() || bin.length() <= 0L) {
            return null;
        }
        if (!bin.canExecute()) {
            //noinspection ResultOfMethodCallIgnored
            bin.setExecutable(true);
        }
        return bin.canExecute() ? bin : null;
    }

    public int getThreads() {
        return threads;
    }

    public int getHashMb() {
        return hashMb;
    }

    public int getWorkerId() {
        return workerId;
    }

    public String getEngineId() {
        return engineId;
    }

    public long getLastNps() {
        return lastNps;
    }

    public int getCacheHits() {
        return cacheHits;
    }

    public int getCacheMisses() {
        return cacheMisses;
    }

    public void boot() throws IOException {
        if (shutDown) {
            throw new IOException("Engine has been shut down");
        }
        ensureProcessRunning();
    }

    private void ensureProcessRunning() throws IOException {
        if (shutDown) {
            throw new IOException("Engine has been shut down");
        }
        Process existing = this.process;
        if (existing != null && existing.isAlive() && stdin != null && stdoutQueue != null) {
            return;
        }
        destroyProcessOnly();

        ProcessBuilder pb = new ProcessBuilder(binaryFile.getAbsolutePath());
        if (workDir != null && workDir.exists()) {
            pb.directory(workDir);
        }
        pb.redirectErrorStream(true);

        Process proc = pb.start();
        LinkedBlockingQueue<String> queue = new LinkedBlockingQueue<>();
        BufferedWriter writer = new BufferedWriter(
            new OutputStreamWriter(proc.getOutputStream(), StandardCharsets.UTF_8)
        );

        Thread reader = new Thread(() -> {
            try (
                BufferedReader br = new BufferedReader(
                    new InputStreamReader(proc.getInputStream(), StandardCharsets.UTF_8)
                )
            ) {
                String line;
                while ((line = br.readLine()) != null) {
                    String trimmed = line.trim();
                    if (!trimmed.isEmpty()) {
                        queue.offer(trimmed);
                    }
                }
            } catch (Exception ignored) {
                // Stream closed when process exits
            } finally {
                queue.offer(EOF_MARKER);
            }
        }, "ChessMind-Stockfish-W" + workerId);
        reader.setDaemon(true);
        reader.start();

        this.process = proc;
        this.stdin = writer;
        this.stdoutQueue = queue;
        this.readerThread = reader;
        this.isSearching = false;
        this.configuredMultiPv = 1;

        try {
            sendCommand("uci");
            long deadline = SystemClock.elapsedRealtime() + INIT_TIMEOUT_MS;
            boolean gotUciOk = false;
            Set<String> supportedOptions = new HashSet<>();

            while (SystemClock.elapsedRealtime() < deadline) {
                long remaining = Math.max(50L, deadline - SystemClock.elapsedRealtime());
                String line = queue.poll(Math.min(250L, remaining), TimeUnit.MILLISECONDS);
                if (line == null) {
                    continue;
                }
                if (EOF_MARKER.equals(line)) {
                    throw new IOException("Stockfish process exited prematurely before uciok");
                }
                if (line.startsWith("id name ")) {
                    String idVal = line.substring("id name ".length()).trim();
                    if (!idVal.isEmpty()) {
                        this.engineId = idVal;
                    }
                } else if (line.startsWith("option name ")) {
                    int typeIdx = line.indexOf(" type ");
                    if (typeIdx > "option name ".length()) {
                        String optName = line
                            .substring("option name ".length(), typeIdx)
                            .trim()
                            .toLowerCase(Locale.ROOT);
                        supportedOptions.add(optName);
                    }
                } else if ("uciok".equals(line) || line.contains("uciok")) {
                    gotUciOk = true;
                    break;
                }
            }

            if (!gotUciOk) {
                throw new IOException("Timed out waiting for uciok from native Stockfish");
            }

            sendCommand("setoption name Threads value " + threads);
            sendCommand("setoption name Hash value " + hashMb);
            if (supportedOptions.contains("uci_analysemode")) {
                sendCommand("setoption name UCI_AnalyseMode value true");
            }
            if (supportedOptions.contains("contempt")) {
                sendCommand("setoption name Contempt value 0");
            }
            if (supportedOptions.contains("analysis contempt")) {
                sendCommand("setoption name Analysis Contempt value Off");
            }
            sendCommand("setoption name MultiPV value 1");
            this.configuredMultiPv = 1;

            if (!awaitReadyBarrier(INIT_TIMEOUT_MS, () -> shutDown)) {
                throw new IOException("Timed out waiting for initial readyok from native Stockfish");
            }
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
            destroyProcessOnly();
            throw new IOException("Interrupted while initializing native Stockfish", ie);
        } catch (IOException ioe) {
            destroyProcessOnly();
            throw ioe;
        }
    }

    private void sendCommand(String cmd) throws IOException {
        BufferedWriter writer = this.stdin;
        if (writer == null) {
            throw new IOException("Stockfish stdin is not open");
        }
        writer.write(cmd);
        writer.write('\n');
        writer.flush();
    }

    private boolean awaitReadyBarrier(long timeoutMs, BooleanSupplier isCancelled)
        throws IOException, InterruptedException {
        sendCommand("isready");
        long deadline = SystemClock.elapsedRealtime() + timeoutMs;
        LinkedBlockingQueue<String> queue = this.stdoutQueue;
        if (queue == null) {
            return false;
        }
        while (SystemClock.elapsedRealtime() < deadline) {
            if (isCancelled.getAsBoolean() || shutDown) {
                return false;
            }
            long remaining = Math.max(25L, deadline - SystemClock.elapsedRealtime());
            String line = queue.poll(Math.min(150L, remaining), TimeUnit.MILLISECONDS);
            if (line == null) {
                continue;
            }
            if (EOF_MARKER.equals(line)) {
                return false;
            }
            if ("readyok".equals(line) || line.contains("readyok")) {
                return true;
            }
        }
        return false;
    }

    public void startNewGame(BooleanSupplier isCancelled) throws IOException {
        if (isCancelled.getAsBoolean() || shutDown) {
            return;
        }
        ensureProcessRunning();
        try {
            if (isSearching) {
                sendCommand("stop");
                isSearching = false;
            }
            sendCommand("ucinewgame");
            if (configuredMultiPv != 1) {
                sendCommand("setoption name MultiPV value 1");
                configuredMultiPv = 1;
            }
            if (!awaitReadyBarrier(READY_BARRIER_TIMEOUT_MS, isCancelled)) {
                if (!isCancelled.getAsBoolean() && !shutDown) {
                    // Respawn cleanly if engine hung on ucinewgame
                    destroyProcessOnly();
                    ensureProcessRunning();
                }
            }
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
            throw new IOException("Interrupted during ucinewgame", ie);
        } catch (IOException ioe) {
            if (!isCancelled.getAsBoolean() && !shutDown) {
                destroyProcessOnly();
                ensureProcessRunning();
            } else {
                throw ioe;
            }
        }
    }

    public EvalResult evaluateFen(
        String fen,
        int depth,
        int multiPv,
        int legalMoveCount,
        long timeoutMs,
        BooleanSupplier isCancelled
    ) throws IOException {
        if (legalMoveCount <= 0) {
            return new EvalResult("", 0, null, Collections.emptyList(), null, null, null, Collections.emptyList());
        }
        if (isCancelled.getAsBoolean() || shutDown) {
            return new EvalResult("", 0, null, Collections.emptyList(), null, null, null, Collections.emptyList());
        }

        int desiredMultiPv = Math.max(1, Math.min(3, Math.min(multiPv, legalMoveCount)));
        int clampedDepth = Math.max(8, Math.min(24, depth));

        String cacheKey = null;
        if (usePositionCache) {
            cacheKey = buildCacheKey(fen, clampedDepth, desiredMultiPv);
            EvalResult cached = positionCache.get(cacheKey);
            if (cached != null) {
                cacheHits++;
                return cached;
            }
            cacheMisses++;
        }

        EvalResult computed = runSingleUciSearchWithRecovery(
            fen,
            clampedDepth,
            desiredMultiPv,
            legalMoveCount,
            timeoutMs,
            isCancelled
        );

        if (usePositionCache && cacheKey != null && !isCancelled.getAsBoolean() && !shutDown) {
            if (computed.cp != null || computed.mate != null) {
                positionCache.put(cacheKey, computed);
            }
        }
        return computed;
    }

    private EvalResult runSingleUciSearchWithRecovery(
        String fen,
        int clampedDepth,
        int desiredMultiPv,
        int legalMoveCount,
        long timeoutMs,
        BooleanSupplier isCancelled
    ) throws IOException {
        ensureProcessRunning();

        try {
            if (isSearching) {
                sendCommand("stop");
                isSearching = false;
            }
            if (desiredMultiPv != configuredMultiPv) {
                sendCommand("setoption name MultiPV value " + desiredMultiPv);
                configuredMultiPv = desiredMultiPv;
            }
            if (!awaitReadyBarrier(READY_BARRIER_TIMEOUT_MS, isCancelled)) {
                if (isCancelled.getAsBoolean() || shutDown) {
                    return new EvalResult("", 0, null, Collections.emptyList(), null, null, null, Collections.emptyList());
                }
                destroyProcessOnly();
                ensureProcessRunning();
                if (desiredMultiPv != configuredMultiPv) {
                    sendCommand("setoption name MultiPV value " + desiredMultiPv);
                    configuredMultiPv = desiredMultiPv;
                }
                if (!awaitReadyBarrier(READY_BARRIER_TIMEOUT_MS, isCancelled)) {
                    return new EvalResult("", 0, null, Collections.emptyList(), null, null, null, Collections.emptyList());
                }
            }

            if (isCancelled.getAsBoolean() || shutDown) {
                return new EvalResult("", 0, null, Collections.emptyList(), null, null, null, Collections.emptyList());
            }

            LinkedBlockingQueue<String> queue = this.stdoutQueue;
            boolean isBlackTurn = isBlackTurnFromFen(fen);
            Map<Integer, PvEntry> pvMap = new HashMap<>();

            this.isSearching = true;
            sendCommand("position fen " + fen);
            sendCommand("go depth " + clampedDepth);

            long effectiveTimeout = Math.max(1500L, Math.min(15000L, timeoutMs));
            long searchDeadline = SystemClock.elapsedRealtime() + effectiveTimeout;
            boolean sentStopOnTimeout = false;
            String rawBestFromEngine = "";
            boolean gotBestMove = false;

            while (true) {
                if (isCancelled.getAsBoolean() || shutDown) {
                    try {
                        sendCommand("stop");
                    } catch (Exception ignored) {
                        // ignore
                    }
                    isSearching = false;
                    return buildEvalResult(rawBestFromEngine, pvMap, legalMoveCount);
                }

                long now = SystemClock.elapsedRealtime();
                if (!sentStopOnTimeout && now >= searchDeadline) {
                    sentStopOnTimeout = true;
                    try {
                        sendCommand("stop");
                    } catch (Exception ignored) {
                        // ignore
                    }
                    searchDeadline = now + POST_STOP_HARD_RESOLVE_MS;
                } else if (sentStopOnTimeout && now >= searchDeadline) {
                    // Engine hung even after stop -> kill process so next ply respawns fresh
                    destroyProcessOnly();
                    break;
                }

                long waitSlice = Math.max(20L, Math.min(150L, searchDeadline - now));
                String line = queue != null ? queue.poll(waitSlice, TimeUnit.MILLISECONDS) : null;
                if (line == null) {
                    continue;
                }
                if (EOF_MARKER.equals(line)) {
                    destroyProcessOnly();
                    break;
                }

                if (line.startsWith("info ")) {
                    Matcher npsMatcher = NPS_PATTERN.matcher(line);
                    if (npsMatcher.find()) {
                        try {
                            long npsVal = Long.parseLong(npsMatcher.group(1));
                            if (npsVal > 0L) {
                                this.lastNps = npsVal;
                            }
                        } catch (NumberFormatException ignored) {
                            // ignore
                        }
                    }

                    parseAndStoreInfoLine(line, isBlackTurn, pvMap);
                } else if (line.startsWith("bestmove ")) {
                    isSearching = false;
                    String[] tokens = line.trim().split("\\s+");
                    if (tokens.length >= 2 && !"(none)".equals(tokens[1])) {
                        rawBestFromEngine = tokens[1];
                    }
                    gotBestMove = true;
                    break;
                }
            }

            if (!gotBestMove) {
                isSearching = false;
            }
            return buildEvalResult(rawBestFromEngine, pvMap, legalMoveCount);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
            destroyProcessOnly();
            throw new IOException("Interrupted during Stockfish search", ie);
        } catch (IOException ioe) {
            destroyProcessOnly();
            if (isCancelled.getAsBoolean() || shutDown) {
                throw ioe;
            }
            return new EvalResult("", 0, null, Collections.emptyList(), null, null, null, Collections.emptyList());
        }
    }

    private static void parseAndStoreInfoLine(
        String line,
        boolean isBlackTurn,
        Map<Integer, PvEntry> pvMap
    ) {
        int pvIdx = line.indexOf(" pv ");
        if (pvIdx < 0) {
            return;
        }
        if (BOUND_PATTERN.matcher(line).find()) {
            return;
        }

        int multipv = 1;
        Matcher mpvMatcher = MULTIPV_PATTERN.matcher(line);
        if (mpvMatcher.find()) {
            try {
                multipv = Integer.parseInt(mpvMatcher.group(1));
            } catch (NumberFormatException e) {
                return;
            }
        }
        if (multipv < 1 || multipv > 3) {
            return;
        }

        int depth = 0;
        Matcher depthMatcher = DEPTH_PATTERN.matcher(line);
        if (depthMatcher.find()) {
            try {
                depth = Integer.parseInt(depthMatcher.group(1));
            } catch (NumberFormatException ignored) {
                depth = 0;
            }
        }

        Integer cpWhite = null;
        Integer mateWhite = null;
        Matcher cpMatcher = SCORE_CP_PATTERN.matcher(line);
        Matcher mateMatcher = SCORE_MATE_PATTERN.matcher(line);
        if (cpMatcher.find()) {
            try {
                int rawCp = Integer.parseInt(cpMatcher.group(1));
                cpWhite = isBlackTurn ? -rawCp : rawCp;
            } catch (NumberFormatException e) {
                return;
            }
        } else if (mateMatcher.find()) {
            try {
                int rawMate = Integer.parseInt(mateMatcher.group(1));
                if (rawMate == 0) {
                    return;
                }
                mateWhite = isBlackTurn ? -rawMate : rawMate;
            } catch (NumberFormatException e) {
                return;
            }
        } else {
            return;
        }

        String pvTail = line.substring(pvIdx + 4).trim();
        if (pvTail.isEmpty()) {
            return;
        }
        String[] rawTokens = pvTail.split("\\s+");
        if (rawTokens.length == 0) {
            return;
        }
        String firstMove = rawTokens[0].trim();
        if (!UCI_MOVE_PATTERN.matcher(firstMove).matches()) {
            return;
        }

        PvEntry prev = pvMap.get(multipv);
        if (prev != null && depth > 0 && depth < prev.depth) {
            return;
        }

        List<String> pvMoves = new ArrayList<>(Math.min(rawTokens.length, 6));
        for (int i = 0; i < rawTokens.length && pvMoves.size() < 6; i++) {
            String tok = rawTokens[i].trim();
            if (!tok.isEmpty()) {
                pvMoves.add(tok);
            }
        }

        pvMap.put(multipv, new PvEntry(cpWhite, mateWhite, pvMoves, depth));
    }

    private static EvalResult buildEvalResult(
        String rawBestFromEngine,
        Map<Integer, PvEntry> pvMap,
        int legalMoveCount
    ) {
        String validBest = (rawBestFromEngine != null && UCI_MOVE_PATTERN.matcher(rawBestFromEngine).matches())
            ? rawBestFromEngine
            : "";

        PvEntry pv1 = pvMap.get(1);
        PvEntry pv2Raw = pvMap.get(2);
        PvEntry pv3 = pvMap.get(3);

        String resolvedBest = !validBest.isEmpty()
            ? validBest
            : (pv1 != null && !pv1.pv.isEmpty() ? pv1.pv.get(0) : "");

        List<String> alternativeGoodMoves = new ArrayList<>(3);
        if (!resolvedBest.isEmpty()) {
            alternativeGoodMoves.add(resolvedBest);
        }

        PvEntry pv2 = null;
        if (
            legalMoveCount > 1 &&
            pv2Raw != null &&
            !pv2Raw.pv.isEmpty() &&
            !pv2Raw.pv.get(0).equals(resolvedBest) &&
            (pv2Raw.cp != null || pv2Raw.mate != null)
        ) {
            pv2 = pv2Raw;
        }

        Integer bestCpWhite = pv1 != null ? pv1.cp : null;
        for (PvEntry candidate : Arrays.asList(pv2, pv3)) {
            if (
                candidate != null &&
                !candidate.pv.isEmpty() &&
                !candidate.pv.get(0).equals(resolvedBest) &&
                bestCpWhite != null &&
                candidate.cp != null &&
                Math.abs(bestCpWhite - candidate.cp) <= 35
            ) {
                String candMove = candidate.pv.get(0);
                if (!alternativeGoodMoves.contains(candMove)) {
                    alternativeGoodMoves.add(candMove);
                }
            }
        }

        List<String> pv1Line = (pv1 != null && !pv1.pv.isEmpty())
            ? pv1.pv
            : (!resolvedBest.isEmpty() ? Collections.singletonList(resolvedBest) : Collections.emptyList());

        return new EvalResult(
            resolvedBest,
            pv1 != null ? pv1.cp : null,
            pv1 != null ? pv1.mate : null,
            pv1Line,
            pv2 != null ? pv2.cp : null,
            pv2 != null ? pv2.mate : null,
            pv2 != null ? pv2.pv.get(0) : null,
            alternativeGoodMoves
        );
    }

    /**
     * Evaluates all plies of a single pre-parsed game using Pass-1 (MultiPV=1)
     * plus selective Pass-2 (MultiPV=2) on qualifying Great Move (!) candidates,
     * returning a JSONArray of RawPlyEvaluation objects matching TypeScript 1:1.
     */
    public JSONArray evaluateGameTwoPass(
        JSONObject gameSpec,
        int depth,
        BooleanSupplier isCancelled,
        Runnable waitIfPaused,
        GamePlyProgressCallback progressCallback
    ) throws IOException, JSONException {
        JSONArray pliesJson = gameSpec.optJSONArray("plies");
        if (pliesJson == null || pliesJson.length() == 0) {
            return new JSONArray();
        }

        String initialFen = gameSpec.optString(
            "initialFen",
            "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
        );
        int initialLegalCount = gameSpec.optInt("initialLegalCount", 20);

        int total = pliesJson.length();
        List<PlyInput> plies = new ArrayList<>(total);
        for (int i = 0; i < total; i++) {
            JSONObject p = pliesJson.getJSONObject(i);
            plies.add(
                new PlyInput(
                    p.optString("u", ""),
                    p.optString("c", (i % 2 == 0) ? "w" : "b"),
                    p.optString("fa", ""),
                    p.optInt("lc", 20),
                    p.optInt("lca", 20),
                    p.optBoolean("go", false),
                    p.optBoolean("cm", false),
                    p.optBoolean("bk", false),
                    p.optBoolean("p2e", false)
                )
            );
        }

        waitIfPaused.run();
        if (isCancelled.getAsBoolean() || shutDown) {
            return new JSONArray();
        }

        startNewGame(isCancelled);

        List<PlyRecord> plyEvals = new ArrayList<>(total);

        // PASS 1: Fast MultiPV=1 sequential scan across the game
        EvalResult prevPosResult = evaluateFen(
            initialFen,
            Math.min(depth, 12),
            1,
            initialLegalCount,
            PER_PLY_SAFETY_TIMEOUT_MS,
            isCancelled
        );

        for (int i = 0; i < total; i++) {
            waitIfPaused.run();
            if (isCancelled.getAsBoolean() || shutDown) {
                return new JSONArray();
            }

            if (progressCallback != null) {
                progressCallback.onPlyProgress(i + 1, total, lastNps, cacheHits, cacheMisses);
            }

            PlyInput ply = plies.get(i);
            PlyRecord rec = new PlyRecord();

            if (ply.isGameOverAfter || ply.legalMoveCountAfter <= 0) {
                if (ply.isCheckmateAfter) {
                    boolean whiteMated = !isBlackTurnFromFen(ply.fenAfter);
                    rec.cp = whiteMated ? -10000 : 10000;
                    rec.mate = whiteMated ? -1 : 1;
                    rec.bestMoveUci = prevPosResult.bestMoveUci;
                    rec.variationUci = prevPosResult.pvLineUci;
                    rec.secondBestCp = prevPosResult.secondBestCp;
                    rec.secondBestMate = prevPosResult.secondBestMate;
                    rec.secondBestMoveUci = prevPosResult.secondBestMoveUci;
                    rec.alternativeGoodMovesUci = prevPosResult.alternativeGoodMovesUci;
                } else {
                    rec.cp = 0;
                    rec.bestMoveUci = prevPosResult.bestMoveUci;
                    rec.variationUci = prevPosResult.pvLineUci;
                }
                plyEvals.add(rec);
                continue;
            }

            EvalResult evalAfter = evaluateFen(
                ply.fenAfter,
                depth,
                1,
                ply.legalMoveCountAfter,
                PER_PLY_SAFETY_TIMEOUT_MS,
                isCancelled
            );

            if (isCancelled.getAsBoolean() || shutDown) {
                return new JSONArray();
            }

            rec.cp = evalAfter.cp;
            rec.mate = evalAfter.mate;
            rec.bestMoveUci = prevPosResult.bestMoveUci;
            rec.variationUci = sliceMax(prevPosResult.pvLineUci, 6);
            rec.replyVariationUci = sliceMax(evalAfter.pvLineUci, 6);
            rec.secondBestCp = prevPosResult.secondBestCp;
            rec.secondBestMate = prevPosResult.secondBestMate;
            rec.secondBestMoveUci = prevPosResult.secondBestMoveUci;
            rec.alternativeGoodMovesUci = prevPosResult.alternativeGoodMovesUci;

            plyEvals.add(rec);
            prevPosResult = evalAfter;
        }

        // PASS 2: Selective MultiPV=2 verification strictly on qualifying 'Best' moves for Great Move (!)
        if (!isCancelled.getAsBoolean() && !shutDown && plyEvals.size() == total) {
            Double prevWhiteCp = LILA_INITIAL_WHITE_CP;
            Integer prevWhiteMate = null;
            double prevWhiteWin = LILA_INITIAL_WHITE_WIN_PERCENT;

            List<Integer> candidateIndices = new ArrayList<>();

            for (int i = 0; i < total; i++) {
                PlyInput meta = plies.get(i);
                PlyRecord ev = plyEvals.get(i);

                Double afterWhiteCp = prevWhiteCp;
                Integer afterWhiteMate = prevWhiteMate;
                if (ev.mate != null) {
                    afterWhiteMate = ev.mate;
                    afterWhiteCp = ev.mate > 0 ? 10000.0 : -10000.0;
                } else if (ev.cp != null) {
                    afterWhiteCp = ev.cp.doubleValue();
                    afterWhiteMate = null;
                }

                double afterWhiteWin = cpToWinPercentage(
                    afterWhiteCp != null ? afterWhiteCp : 0.0,
                    afterWhiteMate
                );
                boolean isWhiteMover = "w".equals(meta.moverColor);
                double moverWinBefore = isWhiteMover ? prevWhiteWin : 100.0 - prevWhiteWin;
                double moverWinAfter = isWhiteMover ? afterWhiteWin : 100.0 - afterWhiteWin;
                double winLoss = Math.max(0.0, moverWinBefore - moverWinAfter);

                int plyNumber = i + 1;
                boolean isForced = meta.legalMoveCountBefore == 1;
                boolean isTheory =
                    meta.matchesBookPrefix &&
                    plyNumber >= 1 &&
                    plyNumber <= 14 &&
                    winLoss < 8.0;

                int moverSign = isWhiteMover ? 1 : -1;
                Integer moverMateBefore =
                    (prevWhiteMate != null && prevWhiteMate != 0)
                        ? (prevWhiteMate * moverSign)
                        : null;
                Integer moverMateAfter =
                    (afterWhiteMate != null && afterWhiteMate != 0)
                        ? (afterWhiteMate * moverSign)
                        : null;

                String pass1Class = classifyMoveByWinLoss(
                    moverWinBefore,
                    moverWinAfter,
                    isForced,
                    isTheory,
                    meta.playedUci,
                    ev.bestMoveUci,
                    moverMateBefore,
                    moverMateAfter
                );

                boolean hasSecondBestAlready = (ev.secondBestCp != null || ev.secondBestMate != null);
                if (
                    !hasSecondBestAlready &&
                    !isTheory &&
                    !isForced &&
                    meta.legalMoveCountBefore > 1 &&
                    meta.pass2StaticEligible &&
                    ("Best".equals(pass1Class) || "Great".equals(pass1Class))
                ) {
                    candidateIndices.add(i);
                }

                prevWhiteCp = afterWhiteCp;
                prevWhiteMate = afterWhiteMate;
                prevWhiteWin = afterWhiteWin;
            }

            int pass2Depth = resolvePass2MultiPvDepth(depth);
            int limit = Math.min(PASS2_MAX_CANDIDATES_PER_GAME, candidateIndices.size());

            for (int c = 0; c < limit; c++) {
                waitIfPaused.run();
                if (isCancelled.getAsBoolean() || shutDown) {
                    return new JSONArray();
                }
                int idx = candidateIndices.get(c);
                PlyInput meta = plies.get(idx);
                String fenBefore = (idx == 0) ? initialFen : plies.get(idx - 1).fenAfter;

                EvalResult mpv2 = evaluateFen(
                    fenBefore,
                    pass2Depth,
                    2,
                    meta.legalMoveCountBefore,
                    PASS2_MULTIPV_TIMEOUT_MS,
                    isCancelled
                );

                boolean hasValidDistinctPv2 =
                    mpv2.secondBestMoveUci != null &&
                    !mpv2.secondBestMoveUci.isEmpty() &&
                    !mpv2.secondBestMoveUci.equals(mpv2.bestMoveUci) &&
                    (mpv2.secondBestCp != null || mpv2.secondBestMate != null);

                if (hasValidDistinctPv2) {
                    PlyRecord target = plyEvals.get(idx);
                    target.bestEvalCp = mpv2.cp;
                    target.bestEvalMate = mpv2.mate;
                    target.secondBestCp = mpv2.secondBestCp;
                    target.secondBestMate = mpv2.secondBestMate;
                    target.secondBestMoveUci = mpv2.secondBestMoveUci;
                    if (!mpv2.alternativeGoodMovesUci.isEmpty()) {
                        target.alternativeGoodMovesUci = mpv2.alternativeGoodMovesUci;
                    }
                }
            }
        }

        JSONArray out = new JSONArray();
        for (PlyRecord rec : plyEvals) {
            out.put(rec.toJson());
        }
        return out;
    }

    public void stopAndQuit() {
        this.shutDown = true;
        destroyProcessOnly();
    }

    private synchronized void destroyProcessOnly() {
        Process proc = this.process;
        BufferedWriter writer = this.stdin;
        Thread reader = this.readerThread;

        this.process = null;
        this.stdin = null;
        this.stdoutQueue = null;
        this.readerThread = null;
        this.isSearching = false;

        if (writer != null) {
            try {
                writer.write("stop\nquit\n");
                writer.flush();
            } catch (Exception ignored) {
                // ignore broken pipe
            }
            try {
                writer.close();
            } catch (Exception ignored) {
                // ignore
            }
        }

        if (proc != null) {
            try {
                if (!proc.waitFor(220L, TimeUnit.MILLISECONDS)) {
                    proc.destroyForcibly();
                }
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
                proc.destroyForcibly();
            } catch (Exception e) {
                proc.destroyForcibly();
            }
        }

        if (reader != null) {
            reader.interrupt();
        }
    }

    private String buildCacheKey(String fen, int depth, int multiPv) {
        String[] parts = fen.trim().split("\\s+");
        String normFen;
        if (parts.length >= 5) {
            normFen = parts[0] + " " + parts[1] + " " + parts[2] + " " + parts[3] + " " + parts[4];
        } else {
            normFen = fen.trim();
        }
        return "d" + depth + "|t" + threads + "|h" + hashMb + "|mpv" + multiPv + "|" + normFen;
    }

    private static boolean isBlackTurnFromFen(String fen) {
        if (fen == null) {
            return false;
        }
        String[] parts = fen.trim().split("\\s+");
        return parts.length > 1 && "b".equals(parts[1]);
    }

    private static int resolvePass2MultiPvDepth(int baseDepth) {
        if (baseDepth <= 10) {
            return Math.max(8, baseDepth);
        }
        return Math.max(10, Math.min(12, baseDepth - 2));
    }

    /**
     * Exact Lichess (`lila` WinPercent.scala) centipawn-to-Win% formula.
     */
    private static double cpToWinPercentage(double cp, Integer mate) {
        if (mate != null && mate != 0) {
            return mate > 0 ? 100.0 : 0.0;
        }
        if (Double.isNaN(cp) || Double.isInfinite(cp)) {
            return 50.0;
        }
        if (cp >= 9999.0) return 100.0;
        if (cp <= -9999.0) return 0.0;

        double clampedCp = Math.max(-1000.0, Math.min(1000.0, cp));
        double winPct = 50.0 + 50.0 * (2.0 / (1.0 + Math.exp(-0.00368208 * clampedCp)) - 1.0);
        if (Double.isNaN(winPct) || Double.isInfinite(winPct)) {
            return 50.0;
        }
        return Math.max(0.0, Math.min(100.0, winPct));
    }

    /**
     * Exact Lichess Win% Move Classification Formula matching `src/utils/lilaFormulas.ts`.
     */
    private static String classifyMoveByWinLoss(
        double winBefore,
        double winAfter,
        boolean isForced,
        boolean isTheory,
        String playedUci,
        String bestMoveUci,
        Integer moverMateBefore,
        Integer moverMateAfter
    ) {
        if (isTheory) return "Book";
        if (isForced) return "Forced";

        String played = playedUci != null ? playedUci.trim().toLowerCase(Locale.ROOT) : "";
        String best = bestMoveUci != null ? bestMoveUci.trim().toLowerCase(Locale.ROOT) : "";
        boolean matchedBestMove = !played.isEmpty() && played.equals(best);

        boolean allowedForcedMate =
            moverMateAfter != null &&
            moverMateAfter < 0 &&
            (moverMateBefore == null || moverMateBefore > 0);
        boolean missedForcedMate =
            moverMateBefore != null &&
            moverMateBefore > 0 &&
            (moverMateAfter == null || moverMateAfter <= 0);

        if (!matchedBestMove && (allowedForcedMate || missedForcedMate)) {
            return "Blunder";
        }
        if (matchedBestMove) {
            return "Best";
        }

        double loss = Math.max(0.0, winBefore - winAfter);
        if (loss <= 1.5) return "Best";
        if (loss <= 3.5) return "Excellent";
        if (loss <= 6.5) return "Good";
        if (loss <= 12.0) return "Inaccuracy";
        if (loss <= 22.0) return "Mistake";
        return "Blunder";
    }

    private static List<String> sliceMax(List<String> list, int max) {
        if (list == null || list.isEmpty()) {
            return Collections.emptyList();
        }
        if (list.size() <= max) {
            return list;
        }
        return new ArrayList<>(list.subList(0, max));
    }

    private static JSONArray toJsonArray(List<String> items) {
        JSONArray arr = new JSONArray();
        for (String s : items) {
            arr.put(s);
        }
        return arr;
    }
}
