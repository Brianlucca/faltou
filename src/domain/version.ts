import { isRecord } from './guards';

export type Update = { version: string; url: string };

const RELEASES_PATH = '/Brianlucca/faltou/releases/';
const APK_NAME = 'faltou.apk';

function parts(version: string): number[] | null {
  return /^\d+(\.\d+)*$/.test(version) ? version.split('.').map(Number) : null;
}

export function isNewer(latest: string, current: string): boolean {
  const next = parts(latest);
  const now = parts(current);
  if (!next || !now) return false;
  for (let index = 0; index < Math.max(next.length, now.length); index += 1) {
    const difference = (next[index] ?? 0) - (now[index] ?? 0);
    if (difference) return difference > 0;
  }
  return false;
}

export function releaseUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    const trusted =
      url.protocol === 'https:' &&
      url.hostname === 'github.com' &&
      !url.username &&
      !url.password &&
      !url.port &&
      url.pathname.startsWith(RELEASES_PATH);
    return trusted ? url.href : null;
  } catch {
    return null;
  }
}

export function readUpdate(payload: unknown, current: string): Update | null {
  if (!isRecord(payload)) return null;
  const { latest } = payload;
  const url = releaseUrl(payload.url);
  return typeof latest === 'string' && url && isNewer(latest, current) ? { version: latest, url } : null;
}

export function hasRelease(payload: unknown): boolean {
  return isRecord(payload) && typeof payload.latest === 'string' && releaseUrl(payload.url) !== null;
}

export function fromGithub(payload: unknown): { latest: string; url: string } | null {
  if (!isRecord(payload) || typeof payload.tag_name !== 'string' || !Array.isArray(payload.assets)) return null;
  const asset: unknown = payload.assets.find((item: unknown) => isRecord(item) && item.name === APK_NAME);
  const url = isRecord(asset) ? releaseUrl(asset.browser_download_url) : null;
  const latest = payload.tag_name.replace(/^v/, '');
  return url && parts(latest) ? { latest, url } : null;
}

export function percent(written: number, total: number): number | null {
  return total > 0 ? Math.min(100, Math.max(0, Math.floor((written / total) * 100))) : null;
}
