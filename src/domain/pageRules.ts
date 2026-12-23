import { parseQr } from './parseQr';

export type Navigation = { allow: true } | { allow: false; upgradeTo?: string; reason: string };

const hostOrScheme = (address: string) => /^[a-z]+:\/*([^/?#]*)/i.exec(address)?.[1] || address.slice(0, 40);

export function checkNavigation(next: string, tried: ReadonlySet<string>, isTopFrame = true): Navigation {
  if (next === 'about:blank' || next === 'about:srcdoc') return { allow: true };
  if (!isTopFrame && next.startsWith('https://')) return { allow: true };

  const link = isTopFrame ? parseQr(next) : null;
  if (!link) return { allow: false, reason: `Bloqueei um endereço fora do governo: ${hostOrScheme(next)}` };
  if (next.startsWith('https://')) return { allow: true };

  const reason = `O site insiste em abrir sem conexão segura (http): ${hostOrScheme(next)}`;
  return tried.has(link.url) ? { allow: false, reason } : { allow: false, upgradeTo: link.url, reason };
}

export function describeLoadError(code: number, description: string): string {
  return `${loadHint(description)} (código ${code}: ${description || 'sem descrição'})`;
}

function loadHint(description: string): string {
  if (/ssl|cert/i.test(description)) return 'O certificado de segurança do site tem problema.';
  if (/cleartext/i.test(description)) return 'O site tentou abrir sem conexão segura.';
  if (/internet|name_not_resolved|timed_out|connection/i.test(description)) return 'Confira a internet e tente de novo.';
  return 'O site não carregou.';
}
