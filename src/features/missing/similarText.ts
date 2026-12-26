import type { MissingItem } from '@/domain/missing';
import type { SimilarBought } from '@/domain/similar';
import { displayName } from '@/shared/lib/displayName';
import { plural } from '@/shared/lib/format';

export function similarText(count: number): string {
  return plural(count, 'com nome parecido para conferir', 'com nomes parecidos para conferir');
}

export function similarHint(missing: MissingItem[], found: Map<string, SimilarBought>): string {
  const [first] = missing.flatMap((item) => {
    const match = found.get(item.key);
    return match ? [`${displayName(item.name)} parece ${displayName(match.name)}`] : [];
  });
  if (!first) return '';
  return found.size > 1 ? `${first} (+${found.size - 1})` : first;
}
