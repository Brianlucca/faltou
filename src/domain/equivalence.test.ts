import { compareItems } from './compare';
import { dismissMissing, readData } from './data';
import { answerPair, forgetPair, itemKeys, mergePairs, readPairs, revertPairs, separateName } from './equivalence';
import { addEntry, listEntries, tickList } from './list';
import { findMissing } from './missing';
import { priceChange, priceProducts } from './prices';
import { readRemote } from './remote';
import { makeData, makeItem } from './testing';
import type { Data } from './types';
import { usualItems } from './usual';

const item = (name: string, unitCents = 100, createdAt = 1) => makeItem(name, { id: `${name}-${createdAt}`, unitCents, createdAt });

const bags = makeData({
  '2026-11': [item('saco de lixo', 800)],
  '2026-12': [item('saco lixo brasileirinho', 900, 2)],
});
const joined = answerPair(bags, 'saco lixo brasileirinho', 'saco de lixo', true, 10);
const keys = (data: Data) => itemKeys(data);
const together = (data: Data, a: string, b: string) => keys(data).of(a) === keys(data).of(b);

describe('itemKeys', () => {
  it('joins in chain under the smallest key, and a different answer wins', () => {
    const chain = answerPair(answerPair(bags, 'b', 'c', true, 1), 'a', 'b', true, 2);

    expect(keys(chain).canon('c')).toBe('a');
    const vetoed = answerPair(chain, 'a', 'c', false, 3);
    expect(together(vetoed, 'a', 'c')).toBe(false);
  });

  it('separates one name and keeps the others together', () => {
    const chain = answerPair(answerPair(bags, 'a', 'b', true, 1), 'b', 'c', true, 2);
    const apart = separateName(chain, 'b', 3);

    expect(together(apart, 'a', 'b')).toBe(false);
    expect(together(apart, 'b', 'c')).toBe(false);
    expect(together(apart, 'a', 'c')).toBe(true);
    expect(together(revertPairs(apart, chain, apart, 4), 'a', 'b')).toBe(true);
  });

  it('reverts only what the action changed', () => {
    const after = answerPair(bags, 'a', 'b', true, 1);
    const synced = answerPair(after, 'c', 'd', true, 2);
    const undone = revertPairs(synced, bags, after, 3);

    expect(together(undone, 'a', 'b')).toBe(false);
    expect(together(undone, 'c', 'd')).toBe(true);

    const overwritten = answerPair(after, 'a', 'b', false, 2);
    expect(revertPairs(overwritten, bags, after, 3).pairs).toEqual(overwritten.pairs);
  });

  it('forgets an answer', () => {
    const forgotten = forgetPair(joined, 'saco de lixo+saco lixo brasileirinho', 20);

    expect(together(forgotten, 'saco de lixo', 'saco lixo brasileirinho')).toBe(false);
  });
});

describe('joined names', () => {
  it('count as one product in prices and comparison', () => {
    const [product] = priceProducts(joined);

    expect(priceProducts(joined)).toHaveLength(1);
    expect(product.name).toBe('saco lixo brasileirinho');
    expect(product.points).toHaveLength(2);
    expect(priceChange(joined, { name: 'saco de lixo', unit: 'un', unitCents: 950 })?.previousCents).toBe(900);
    const items = (month: '2026-11' | '2026-12') => Object.values(joined.purchases).find((p) => p!.month === month)!.items;
    expect(compareItems(items('2026-11'), items('2026-12'), keys(joined)).both).toHaveLength(1);
  });

  it('count as one habit, also when dismissed or listed under the other name', () => {
    expect(findMissing(bags, '2026-12').items).toHaveLength(1);
    expect(findMissing(joined, '2026-12').items).toHaveLength(0);

    const next = findMissing(joined, '2027-01').items;
    expect(next).toHaveLength(1);
    expect(findMissing(dismissMissing(joined, '2027-01', 'saco lixo brasileirinho'), '2027-01').items).toHaveLength(0);
    expect(usualItems(addEntry(joined, 'saco de lixo', 30), '2027-01')).toEqual([]);
  });

  it('tick the list entry written with the other name', () => {
    const listed = addEntry(joined, 'saco de lixo', 30);
    const ticked = tickList(listed, [item('saco lixo brasileirinho', 900, 5)], 40);

    expect(listEntries(ticked)[0].done).toBe(true);
  });
});

describe('stored answers', () => {
  it('merges the same way in both orders, ties going to undone, then different', () => {
    const same = answerPair(bags, 'a', 'b', true, 5).pairs;
    const different = answerPair(bags, 'a', 'b', false, 5).pairs;
    const undone = { 'a+b': { ...same!['a+b']!, deleted: true } };

    expect(mergePairs(same, different)).toEqual(different);
    expect(mergePairs(different, same)).toEqual(different);
    expect(mergePairs(different, undone)).toEqual(undone);
    expect(mergePairs(undone, different)).toEqual(undone);
    expect(mergePairs(same, answerPair(bags, 'a', 'b', false, 4).pairs)).toEqual(same);
  });

  it('reads old and damaged data', () => {
    expect(readData(bags).data.pairs).toBeUndefined();
    expect(readData(JSON.parse(JSON.stringify(joined))).data.pairs).toEqual(joined.pairs);

    const read = readPairs({ ...joined.pairs, 'x+y': { id: 'x+y' } });
    expect(read.pairs).toEqual(joined.pairs);
    expect(Object.keys(read.unreadable)).toEqual(['x+y']);
    expect(read.lossless).toBe(false);
  });

  it('is ignored by the month reader', () => {
    const remote = readRemote([['respostas', { pairs: joined.pairs } as object]], []);

    expect(remote.months).toEqual([]);
    expect(remote.unreadableMonths.size).toBe(0);
    expect(remote.data.purchases).toEqual({});
  });
});
