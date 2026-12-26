import type { MissingItem } from '@/domain/missing';
import type { SimilarBought } from '@/domain/similar';

import { similarHint } from './similarText';

const missing = [{ key: 'cafe', name: 'Cafe' }, { key: 'sabao', name: 'Sabao' }] as MissingItem[];
const match = (name: string) => ({ name }) as SimilarBought;

describe('similarHint', () => {
  it('says which missing name looks like which bought one', () => {
    expect(similarHint(missing, new Map([['cafe', match('Cafe Pilao')]]))).toBe('Cafe parece Cafe Pilao');
  });

  it('names the first pair and counts the rest', () => {
    const found = new Map([['sabao', match('Sabao Omo')], ['cafe', match('Cafe Pilao')]]);
    expect(similarHint(missing, found)).toBe('Cafe parece Cafe Pilao (+1)');
  });

  it('is empty without a similar name', () => {
    expect(similarHint(missing, new Map())).toBe('');
  });
});
