import { isRecord } from './guards';

export type Update = { version: string; url: string };

const RELEASES_PATH = '/Brianlucca/faltou/releases/';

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

/** Só as releases do próprio app: a resposta da API não pode mandar a pessoa para outro lugar. */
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

/** Resposta de `GET /v1/version`: `{ latest, url }`. */
export function readUpdate(payload: unknown, current: string): Update | null {
  if (!isRecord(payload)) return null;
  const { latest } = payload;
  const url = releaseUrl(payload.url);
  return typeof latest === 'string' && url && isNewer(latest, current) ? { version: latest, url } : null;
}
