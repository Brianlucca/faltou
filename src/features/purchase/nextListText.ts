import { listNames, plural } from '@/shared/lib/format';

export function addedText(added: number, skipped: string[]): string {
  const text = `${plural(added, 'item posto', 'itens postos')} na Lista`;
  if (!skipped.length) return text;
  return `${text} · ${listNames(skipped, 2)} ${skipped.length === 1 ? 'já estava' : 'já estavam'} lá`;
}
