import { Capacitor, PluginListenerHandle, registerPlugin } from '@capacitor/core';

export interface InstalledVersionInfo {
  versionCode: number;
  versionName: string;
}

export interface DownloadProgressEvent {
  progress: number;
  downloadedBytes: number;
  totalBytes: number;
}

export interface DownloadAndInstallResult {
  permissionRequired?: boolean;
  installedTriggered?: boolean;
}

interface AppUpdaterPluginContract {
  getInstalledVersion(): Promise<InstalledVersionInfo>;
  downloadAndInstall(options: {
    url: string;
    fileName: string;
    expectedSize?: number;
  }): Promise<DownloadAndInstallResult>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (event: DownloadProgressEvent) => void
  ): Promise<PluginListenerHandle>;
}

export interface AvailableAppUpdate {
  versionName: string;
  versionCode?: number;
  tagName: string;
  downloadUrl: string;
  fileName: string;
  expectedSize?: number;
}

const GITHUB_LATEST_RELEASE_URL =
  'https://api.github.com/repos/khaledelsharkawey7-creator/chessmind-app/releases/latest';

const AppUpdater = registerPlugin<AppUpdaterPluginContract>('AppUpdater');

function normalizeVersionParts(version: string): number[] {
  return version
    .trim()
    .replace(/^[vV]/, '')
    .split('-')[0]
    .split('.')
    .map((part) => {
      const parsed = Number.parseInt(part, 10);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    });
}

export function compareVersions(candidate: string, current: string): number {
  const a = normalizeVersionParts(candidate);
  const b = normalizeVersionParts(current);
  const maxLen = Math.max(a.length, b.length);

  for (let i = 0; i < maxLen; i += 1) {
    const numA = a[i] ?? 0;
    const numB = b[i] ?? 0;
    if (numA > numB) return 1;
    if (numA < numB) return -1;
  }
  return 0;
}

export function extractReleaseVersionCode(body?: string | null): number | null {
  if (!body || typeof body !== 'string') return null;
  const match = body.match(/versionCode\s*[:=]?\s*(\d+)/i);
  if (!match) return null;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function isEligibleAppUpdate(params: {
  installedVersionName: string;
  installedVersionCode: number;
  releaseVersionName: string;
  releaseVersionCode?: number | null;
}): boolean {
  const {
    installedVersionName,
    installedVersionCode,
    releaseVersionName,
    releaseVersionCode,
  } = params;
  if (!releaseVersionName.trim()) {
    return false;
  }

  // Android strictly rejects installing an APK with a lower versionCode (INSTALL_FAILED_VERSION_DOWNGRADE).
  if (
    typeof releaseVersionCode === 'number' &&
    Number.isFinite(releaseVersionCode) &&
    releaseVersionCode > 0 &&
    Number.isFinite(installedVersionCode) &&
    installedVersionCode > 0
  ) {
    if (releaseVersionCode < installedVersionCode) {
      return false;
    }
    if (releaseVersionCode > installedVersionCode) {
      return compareVersions(releaseVersionName, installedVersionName) >= 0;
    }
    return false;
  }

  return compareVersions(releaseVersionName, installedVersionName) > 0;
}

export async function checkForAppUpdate(): Promise<AvailableAppUpdate | null> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    return null;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 6000);

  try {
    const installed = await AppUpdater.getInstalledVersion();
    const response = await fetch(GITHUB_LATEST_RELEASE_URL, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const release = (await response.json()) as {
      tag_name?: string;
      body?: string;
      draft?: boolean;
      prerelease?: boolean;
      assets?: Array<{
        name?: string;
        size?: number;
        browser_download_url?: string;
      }>;
    };

    if (!release || release.draft || !release.tag_name) {
      return null;
    }

    const latestVersion = release.tag_name.trim().replace(/^[vV]/, '');
    const releaseVersionCode = extractReleaseVersionCode(release.body);

    if (
      !isEligibleAppUpdate({
        installedVersionName: installed.versionName,
        installedVersionCode: installed.versionCode,
        releaseVersionName: latestVersion,
        releaseVersionCode,
      })
    ) {
      return null;
    }

    const apkAsset = (release.assets ?? []).find(
      (asset) =>
        typeof asset?.name === 'string' &&
        asset.name.toLowerCase().endsWith('.apk') &&
        typeof asset?.browser_download_url === 'string' &&
        asset.browser_download_url.startsWith('https://')
    );

    if (!apkAsset || !apkAsset.browser_download_url || !apkAsset.name) {
      return null;
    }

    const expectedSize =
      typeof apkAsset.size === 'number' && Number.isFinite(apkAsset.size) && apkAsset.size > 0
        ? apkAsset.size
        : undefined;

    return {
      versionName: latestVersion,
      versionCode: releaseVersionCode ?? undefined,
      tagName: release.tag_name.trim(),
      downloadUrl: apkAsset.browser_download_url,
      fileName: apkAsset.name,
      expectedSize,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function downloadAndInstallUpdate(
  update: AvailableAppUpdate,
  onProgress: (progress: number) => void
): Promise<DownloadAndInstallResult> {
  const listener = await AppUpdater.addListener('downloadProgress', (event) => {
    const safeProgress = Math.max(0, Math.min(100, Math.round(event.progress ?? 0)));
    onProgress(safeProgress);
  });

  try {
    return await AppUpdater.downloadAndInstall({
      url: update.downloadUrl,
      fileName: update.fileName,
      ...(update.expectedSize ? { expectedSize: update.expectedSize } : {}),
    });
  } finally {
    await listener.remove();
  }
}
