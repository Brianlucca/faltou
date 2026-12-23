import { addPurchase, createPurchase, monthItems, purchasesOf, removePurchase } from './data';
import { mergeData } from './merge';
import { makeData, makeItem } from './testing';
import type { Closing, Data } from './types';

const closed = (at: number): Closing => ({ at, done: true });
const open = (at: number): Closing => ({ at, done: false });

function close(data: Data, finished: Record<string, Closing>): Data {
  const purchases = { ...data.purchases };
  for (const [id, closing] of Object.entries(finished)) purchases[id] = { ...purchases[id]!, finished: closing };
  return { ...data, purchases };
}

test('junta os dois lados e o aparelho vence no mesmo item', () => {
  const local = makeData({ '2026-08': [makeItem('Café', { unitCents: 500 })] });
  const remote = makeData({ '2026-08': [makeItem('Café'), makeItem('Leite')], '2026-07': [makeItem('Sal')] });
  const merged = mergeData(local, remote);
  expect(monthItems(merged, '2026-08')).toEqual([makeItem('Café', { unitCents: 500 }), makeItem('Leite')]);
  expect(monthItems(merged, '2026-07')).toEqual([makeItem('Sal')]);
});

test('compra criada em outro aparelho entra com o próximo número', () => {
  const [mine, theirs] = [1, 2].map((now) => createPurchase('2026-08', now));
  const merged = mergeData(addPurchase(makeData({}), mine), addPurchase(makeData({}), theirs));
  expect(purchasesOf(merged, '2026-08').map((purchase) => [purchase.id, purchase.number])).toEqual([
    [mine.id, 1],
    [theirs.id, 2],
  ]);
  expect(merged.lastNumber).toEqual({ '2026-08': 2 });
});

test('não traz de volta item nem compra excluídos', () => {
  const remote = makeData({ '2026-08': [makeItem('Café')], '2026-07': [] });
  const local = removePurchase(makeData({ '2026-08': [makeItem('Café')], '2026-07': [] }), '2026-08');
  const emptied = removePurchase(local, '2026-07');
  expect(mergeData(emptied, remote).purchases).toEqual({});
});

test('exclusão feita em outro aparelho também apaga aqui', () => {
  const local = makeData({ '2026-08': [makeItem('Café')] });
  const remote = makeData({}, { removed: ['2026-08', 'Café'] });
  const merged = mergeData(local, remote);
  expect(merged.purchases).toEqual({});
  expect(merged.removed).toEqual(['2026-08', 'Café']);
});

test('dispensa desfeita no aparelho não volta da nuvem', () => {
  const local = makeData({}, { dismissed: { '2026-08': [] } });
  const remote = makeData({}, { dismissed: { '2026-08': ['cafe'], '2026-07': ['sal'] } });
  expect(mergeData(local, remote).dismissed).toEqual({ '2026-08': [], '2026-07': ['sal'] });
});

test('entre finalizar e reabrir vence o mais recente, dos dois lados', () => {
  const months = { '2026-08': [makeItem('Café')], '2026-07': [makeItem('Sal')] };
  const local = close(makeData(months), { '2026-08': open(9), '2026-07': closed(2) });
  const remote = close(makeData(months), { '2026-08': closed(5), '2026-07': open(4) });
  const { purchases } = mergeData(local, remote);
  expect([purchases['2026-08']!.finished, purchases['2026-07']!.finished]).toEqual([open(9), open(4)]);
});

test('item da nuvem em compra finalizada no aparelho entra e reabre a compra', () => {
  const local = close(makeData({ '2026-08': [makeItem('Café')] }), { '2026-08': closed(5) });
  const remote = makeData({ '2026-08': [makeItem('Leite')] });
  const merged = mergeData(local, remote, 20);

  expect(monthItems(merged, '2026-08')).toEqual([makeItem('Café'), makeItem('Leite')]);
  expect(merged.purchases['2026-08']!.finished).toEqual(open(20));
  expect(mergeData(merged, remote, 30)).toEqual(merged);
});

test('compra fechada que chega inteira da nuvem continua fechada', () => {
  const remote = close(makeData({ '2026-08': [makeItem('Café')] }), { '2026-08': closed(5) });
  expect(mergeData(makeData({}), remote, 20).purchases['2026-08']!.finished).toEqual(closed(5));
});
