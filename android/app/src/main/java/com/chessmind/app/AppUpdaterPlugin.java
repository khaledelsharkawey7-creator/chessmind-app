package com.chessmind.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    private static final int MAX_REDIRECTS = 8;
    private static final int CONNECT_TIMEOUT_MS = 15000;
    private static final int READ_TIMEOUT_MS = 60000;
    private static final long MIN_APK_BYTES = 1024 * 64;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean downloading = new AtomicBoolean(false);

    @PluginMethod
    public void getInstalledVersion(PluginCall call) {
        Context context = getContext();
        try {
            PackageInfo info = getInstalledPackageInfo(context);
            long versionCode = extractVersionCode(info);
            String versionName = info.versionName != null ? info.versionName : "1.0.0";

            JSObject result = new JSObject();
            result.put("versionCode", versionCode);
            result.put("versionName", versionName);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Failed to read installed version", e);
        }
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String rawUrl = call.getString("url", "");
        String rawFileName = call.getString("fileName", "ChessMind-update.apk");
        Long expectedSizeObj = call.getLong("expectedSize");
        long expectedSize = expectedSizeObj != null ? expectedSizeObj : -1L;

        if (rawUrl == null || !rawUrl.startsWith("https://")) {
            call.reject("A valid HTTPS download URL is required");
            return;
        }

        Context context = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (!context.getPackageManager().canRequestPackageInstalls()) {
                openUnknownAppSourcesSettings(context);
                JSObject result = new JSObject();
                result.put("permissionRequired", true);
                call.resolve(result);
                return;
            }
        }

        if (!downloading.compareAndSet(false, true)) {
            call.reject("A download is already in progress");
            return;
        }

        String safeFileName = sanitizeFileName(rawFileName);
        executor.execute(() -> {
            HttpURLConnection connection = null;
            File updatesDir = new File(context.getCacheDir(), "updates");
            File tempFile = new File(updatesDir, safeFileName + ".part");
            File targetFile = new File(updatesDir, safeFileName);

            try {
                if (!updatesDir.exists() && !updatesDir.mkdirs()) {
                    throw new IllegalStateException("Unable to create updates cache directory");
                }
                cleanupOldApks(updatesDir, safeFileName);

                emitProgress(0, 0, expectedSize > 0 ? expectedSize : -1);

                connection = openFollowingRedirects(rawUrl);
                int responseCode = connection.getResponseCode();
                if (responseCode < 200 || responseCode >= 300) {
                    throw new IllegalStateException("HTTP error " + responseCode);
                }

                long contentLength = connection.getContentLengthLong();
                long totalBytes = contentLength > 0 ? contentLength : expectedSize;
                long downloadedBytes = 0;
                int lastReportedPercent = 0;

                try (
                    InputStream input = new BufferedInputStream(connection.getInputStream());
                    FileOutputStream output = new FileOutputStream(tempFile)
                ) {
                    byte[] buffer = new byte[16384];
                    int bytesRead;
                    while ((bytesRead = input.read(buffer)) != -1) {
                        output.write(buffer, 0, bytesRead);
                        downloadedBytes += bytesRead;

                        if (totalBytes > 0) {
                            int percent = (int) Math.min(99L, (downloadedBytes * 100L) / totalBytes);
                            if (percent > lastReportedPercent) {
                                lastReportedPercent = percent;
                                emitProgress(percent, downloadedBytes, totalBytes);
                            }
                        }
                    }
                    output.flush();
                }

                if (downloadedBytes < MIN_APK_BYTES) {
                    throw new IllegalStateException("Downloaded file is too small to be a valid APK");
                }
                if (contentLength > 0 && downloadedBytes != contentLength) {
                    throw new IllegalStateException(
                        "Incomplete download (" + downloadedBytes + " of " + contentLength + " bytes)"
                    );
                }
                if (expectedSize > 0 && downloadedBytes != expectedSize) {
                    throw new IllegalStateException(
                        "Downloaded size mismatch (" + downloadedBytes + " of " + expectedSize + " bytes)"
                    );
                }

                validateApkIntegrity(context, tempFile);

                if (targetFile.exists() && !targetFile.delete()) {
                    throw new IllegalStateException("Unable to replace existing APK file");
                }
                if (!tempFile.renameTo(targetFile)) {
                    throw new IllegalStateException("Unable to finalize downloaded APK");
                }

                emitProgress(100, downloadedBytes, totalBytes > 0 ? totalBytes : downloadedBytes);
                launchPackageInstaller(context, targetFile);

                JSObject result = new JSObject();
                result.put("permissionRequired", false);
                result.put("installedTriggered", true);
                call.resolve(result);
            } catch (Exception e) {
                if (tempFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                }
                call.reject("Failed to download or install update: " + e.getMessage(), e);
            } finally {
                if (connection != null) {
                    connection.disconnect();
                }
                downloading.set(false);
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
        super.handleOnDestroy();
    }

    private void emitProgress(int progress, long downloadedBytes, long totalBytes) {
        JSObject data = new JSObject();
        data.put("progress", progress);
        data.put("downloadedBytes", downloadedBytes);
        data.put("totalBytes", totalBytes);
        notifyListeners("downloadProgress", data);
    }

    private void openUnknownAppSourcesSettings(Context context) {
        Intent intent = new Intent(
            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
            Uri.parse("package:" + context.getPackageName())
        );
        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(() -> activity.startActivity(intent));
        } else {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
        }
    }

    private void launchPackageInstaller(Context context, File apkFile) {
        Uri apkUri = FileProvider.getUriForFile(
            context,
            context.getPackageName() + ".fileprovider",
            apkFile
        );
        Intent installIntent = new Intent(Intent.ACTION_VIEW);
        installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
        installIntent.setClipData(ClipData.newRawUri("", apkUri));
        installIntent.putExtra(Intent.EXTRA_NOT_UNKNOWN_SOURCE, true);
        installIntent.putExtra(Intent.EXTRA_RETURN_RESULT, false);
        installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);

        try {
            PackageManager pm = context.getPackageManager();
            List<ResolveInfo> resolved = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                ? pm.queryIntentActivities(
                    installIntent,
                    PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY)
                )
                : pm.queryIntentActivities(installIntent, PackageManager.MATCH_DEFAULT_ONLY);
            for (ResolveInfo info : resolved) {
                if (info != null && info.activityInfo != null && info.activityInfo.packageName != null) {
                    context.grantUriPermission(
                        info.activityInfo.packageName,
                        apkUri,
                        Intent.FLAG_GRANT_READ_URI_PERMISSION
                    );
                }
            }
        } catch (Exception ignored) {
            // Intent flags + ClipData still grant read access to the system package installer.
        }

        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(() -> {
                try {
                    activity.startActivity(installIntent);
                } catch (Exception ignored) {
                    context.startActivity(installIntent);
                }
            });
        } else {
            context.startActivity(installIntent);
        }
    }

    private static PackageInfo getInstalledPackageInfo(Context context)
        throws PackageManager.NameNotFoundException {
        PackageManager pm = context.getPackageManager();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return pm.getPackageInfo(
                context.getPackageName(),
                PackageManager.PackageInfoFlags.of(0)
            );
        }
        return pm.getPackageInfo(context.getPackageName(), 0);
    }

    private static long extractVersionCode(PackageInfo info) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            return info.getLongVersionCode();
        }
        //noinspection deprecation
        return info.versionCode;
    }

    private static void validateApkIntegrity(Context context, File apkFile) throws Exception {
        byte[] header = new byte[4];
        try (FileInputStream fis = new FileInputStream(apkFile)) {
            int read = fis.read(header);
            if (
                read != 4 ||
                header[0] != 0x50 ||
                header[1] != 0x4B ||
                header[2] != 0x03 ||
                header[3] != 0x04
            ) {
                throw new IllegalStateException("Downloaded file is not a valid APK archive");
            }
        }

        PackageManager pm = context.getPackageManager();
        PackageInfo archiveInfo = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
            ? pm.getPackageArchiveInfo(
                apkFile.getAbsolutePath(),
                PackageManager.PackageInfoFlags.of(0)
            )
            : pm.getPackageArchiveInfo(apkFile.getAbsolutePath(), 0);

        if (archiveInfo == null || archiveInfo.packageName == null) {
            throw new IllegalStateException("Downloaded APK could not be parsed by Android");
        }
        if (!context.getPackageName().equals(archiveInfo.packageName)) {
            throw new IllegalStateException(
                "APK package mismatch (" + archiveInfo.packageName + ")"
            );
        }

        PackageInfo installedInfo = getInstalledPackageInfo(context);
        long installedCode = extractVersionCode(installedInfo);
        long archiveCode = extractVersionCode(archiveInfo);
        if (archiveCode < installedCode) {
            throw new IllegalStateException(
                "Update versionCode (" + archiveCode + ") is lower than installed versionCode (" + installedCode + ")"
            );
        }
    }

    private static HttpURLConnection openFollowingRedirects(String initialUrl) throws Exception {
        String currentUrl = initialUrl;
        for (int i = 0; i <= MAX_REDIRECTS; i++) {
            if (!currentUrl.startsWith("https://")) {
                throw new IllegalStateException("Refusing non-HTTPS redirect URL");
            }
            HttpURLConnection conn = (HttpURLConnection) new URL(currentUrl).openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
            conn.setReadTimeout(READ_TIMEOUT_MS);
            conn.setRequestProperty("User-Agent", "ChessMind-Android-Updater");
            conn.setRequestProperty("Accept", "application/vnd.android.package-archive, application/octet-stream, */*");

            int code = conn.getResponseCode();
            if (
                code == HttpURLConnection.HTTP_MOVED_PERM ||
                code == HttpURLConnection.HTTP_MOVED_TEMP ||
                code == HttpURLConnection.HTTP_SEE_OTHER ||
                code == 307 ||
                code == 308
            ) {
                String location = conn.getHeaderField("Location");
                conn.disconnect();
                if (location == null || location.isEmpty()) {
                    throw new IllegalStateException("Redirect without Location header");
                }
                currentUrl = new URL(new URL(currentUrl), location).toString();
                continue;
            }
            return conn;
        }
        throw new IllegalStateException("Too many HTTP redirects");
    }

    private static String sanitizeFileName(String name) {
        String base = (name == null || name.trim().isEmpty()) ? "ChessMind-update.apk" : name.trim();
        base = base.replaceAll("[^a-zA-Z0-9._-]", "_");
        if (!base.endsWith(".apk")) {
            base = base + ".apk";
        }
        return base;
    }

    private static void cleanupOldApks(File dir, String keepFileName) {
        File[] files = dir.listFiles();
        if (files == null) {
            return;
        }
        for (File f : files) {
            if (!f.getName().equals(keepFileName)) {
                //noinspection ResultOfMethodCallIgnored
                f.delete();
            }
        }
    }
}
