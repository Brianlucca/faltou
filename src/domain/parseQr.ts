export type ReceiptLink = {
  url: string;
  accessKey: string | null;
};

const OFFICIAL_HOST = /^([a-z0-9-]+\.)+gov\.br$/;

function toUrl(text: string): URL | null {
  try {
    return new URL(text.trim());
  } catch {
    return null;
  }
}

export function parseQr(text: string): ReceiptLink | null {
  const url = toUrl(text);
  if (!url || !['https:', 'http:'].includes(url.protocol)) return null;
  if (!OFFICIAL_HOST.test(url.hostname)) return null;
  if (url.username || url.password || url.port) return null;

  url.protocol = 'https:';
  const accessKey = /^\d{44}(?!\d)/.exec(url.searchParams.get('p') ?? '')?.[0] ?? null;
  return { url: url.toString(), accessKey };
}
