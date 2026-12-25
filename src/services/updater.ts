import { APP_VERSION, GITHUB_REPO } from '@/lib/constants';
import { isNativeAndroid, WithinUpdater } from '@/services/nativeAudio';

export interface UpdateInfo {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseNotes?: string;
  apkUrl?: string;
  releasePageUrl?: string;
}

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export async function getCurrentAppVersion(): Promise<string> {
  if (isNativeAndroid) {
    try {
      const info = await WithinUpdater.getAppVersion();
      if (info.versionName) return info.versionName;
    } catch {
      // Fallback to build version
    }
  }
  return APP_VERSION;
}

export async function checkForLatestRelease(): Promise<UpdateInfo | null> {
  if (!GITHUB_REPO) return null;
  const currentVersion = await getCurrentAppVersion();

  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      tag_name?: string;
      body?: string;
      html_url?: string;
      assets?: Array<{ name: string; browser_download_url: string }>;
    };
    const latestVersion = (json.tag_name || '').replace(/^v/i, '');
    if (!latestVersion) return null;
    const apkAsset = json.assets?.find((a) => a.name.toLowerCase().endsWith('.apk'));

    return {
      hasUpdate: compareSemver(latestVersion, currentVersion) > 0,
      currentVersion,
      latestVersion,
      releaseNotes: json.body,
      apkUrl: apkAsset?.browser_download_url,
      releasePageUrl: json.html_url,
    };
  } catch {
    return null;
  }
}
