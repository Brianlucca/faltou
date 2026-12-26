import { answeredPairs, answerPair, itemKeys, joinPair, revertPairs, separateName } from './equivalence';
import { itemKey } from './normalize';
import { openedProduct, priceChange, priceChanges, priceProducts, unpricedProducts, variationAt } from './prices';
import { makeData, makeItem } from './testing';
import type { Data } from './types';

const item = (name: string, unitCents: number | null, createdAt = 1, unit: 'un' | 'kg' | 'g' = 'un') =>
  makeItem(name, { id: `${name}-${createdAt}-${unit}`, unitCents, createdAt, unit });

describe('priceProducts', () => {
  it('keeps the last price of each month, oldest month first', () => {
    const data = makeData({
      '2026-12': [item('Arroz', 900, 5), item('Arroz', 800, 3)],
      '2026-10': [item('arroz', 700)],
    });

    expect(priceProducts(data)).toEqual([
      {
        key: 'arroz|un',
        name: 'Arroz',
        unit: 'un',
        variant: 'un',
        names: [{ key: 'arroz', name: 'Arroz' }],
        joined: [],
        points: [
          { month: '2026-10', unitCents: 700 },
          { month: '2026-12', unitCents: 900 },
        ],
        lastMonth: '2026-12',
      },
    ]);
  });

  it('orders purchases of the same month by creation', () => {
    const data = makeData(
      {},
      {
        purchases: {
          late: { id: 'late', month: '2026-12', number: 1, createdAt: 20, items: [item('Leite', 600, 1)] },
          early: { id: 'early', month: '2026-12', number: 2, createdAt: 10, items: [item('Leite', 500, 9)] },
        },
      },
    );

    expect(priceProducts(data)[0].points).toEqual([{ month: '2026-12', unitCents: 600 }]);
  });

  it('splits by price unit and merges g with kg', () => {
    const data = makeData({
      '2026-11': [item('Queijo', 4000, 1, 'g')],
      '2026-12': [item('Queijo', 4200, 2, 'kg'), item('Queijo', 900, 3)],
    });

    expect(priceProducts(data).map(({ key, points }) => [key, points.length])).toEqual([
      ['queijo|kg', 2],
      ['queijo|un', 1],
    ]);
  });

  it('splits counted products by the size written in the name', () => {
    const data = makeData({
      '2026-11': [item('Arroz 5kg', 2900), item('Refri 1,5L', 900)],
      '2026-12': [item('Arroz 1kg', 700, 2), item('Arroz 5 KG', 3000, 3), item('Refri 1.5 l', 950, 4)],
    });

    expect(priceProducts(data).map(({ key, points }) => [key, points.length])).toEqual([
      ['arroz|un|1kg', 1],
      ['arroz|un|5kg', 2],
      ['refri|un|1.5l', 2],
    ]);
  });

  it('ignores the size in the name when priced by weight', () => {
    const data = makeData({
      '2026-11': [item('Carne 1kg', 4000, 1, 'kg')],
      '2026-12': [item('Carne', 4200, 2, 'kg')],
    });

    expect(priceProducts(data).map(({ points }) => points.length)).toEqual([2]);
  });

  it('ignores items without price and sorts by name', () => {
    const data = makeData({ '2026-12': [item('Óleo', 700), item('Café', null), item('Sal', 0), item('Banana', 300)] });

    expect(priceProducts(data).map((product) => product.name)).toEqual(['Banana', 'Óleo']);
  });
});

describe('priceProducts with joined names', () => {
  const coupon = 'LAVA LOUCA LIQ ESPUMIL 500ML M';
  const rows = (data: Data) => priceProducts(data).map(({ variant, points }) => [variant, points.length]);

  it('puts the name without a size together with the only sized one', () => {
    const data = makeData({ '2026-11': [item('lava louça', 250)], '2026-12': [item(coupon, 279, 2)] });

    expect(rows(answerPair(data, itemKey(coupon), itemKey('lava louça'), true, 1))).toEqual([['un|500ml', 2]]);
  });

  it('never mixes two sizes, leaving the unsized name on its own', () => {
    const data = makeData({
      '2026-10': [item('lava louça', 250)],
      '2026-11': [item('lava louça neutro 1L', 500, 2)],
      '2026-12': [item(coupon, 279, 3)],
    });
    const first = answerPair(data, itemKey(coupon), itemKey('lava louça'), true, 1);
    const joined = answerPair(first, itemKey('lava louça neutro'), itemKey('lava louça'), true, 2);

    expect(rows(joined).sort()).toEqual([
      ['un', 1],
      ['un|1l', 1],
      ['un|500ml', 1],
    ]);
  });

  it('keeps Arroz 1kg and Arroz 5kg on separate rows', () => {
    const data = makeData({ '2026-11': [item('Arroz 1kg', 700)], '2026-12': [item('Arroz 5kg', 3000, 2)] });

    expect(rows(data).sort()).toEqual([
      ['un|1kg', 1],
      ['un|5kg', 1],
    ]);
  });
});

describe('join, separate, join', () => {
  const data = makeData({
    '2026-10': [item('saco lixo', 800)],
    '2026-11': [item('saco lixo forte', 850, 2)],
    '2026-12': [item('saco lixo azul', 900, 3)],
  });
  const chain = answerPair(answerPair(data, 'saco lixo', 'saco lixo forte', true, 1), 'saco lixo forte', 'saco lixo azul', true, 2);
  const different = (from: Data) => answeredPairs(from).filter((pair) => !pair.same);

  it('lists a separated name and joins the whole group again', () => {
    const apart = separateName(chain, 'saco lixo forte', 3);

    expect(priceProducts(apart)).toHaveLength(2);
    expect(different(apart)).toHaveLength(2);

    const { a, b } = different(apart)[0]!;
    const joined = joinPair(apart, a, b, 4);
    expect(priceProducts(joined)).toHaveLength(1);
    expect(different(joined)).toEqual([]);

    expect(priceProducts(revertPairs(joined, apart, joined, 5))).toHaveLength(2);
    expect(priceProducts(separateName(joined, 'saco lixo forte', 6))).toHaveLength(2);
  });

  it('joins groups that a different answer kept apart', () => {
    const pairs = answerPair(answerPair(data, 'saco lixo', 'saco lixo forte', true, 1), 'saco lixo', 'saco lixo azul', false, 2);
    const joined = joinPair(pairs, 'saco lixo forte', 'saco lixo azul', 3);

    expect(itemKeys(joined).canon('saco lixo azul')).toBe(itemKeys(joined).canon('saco lixo'));
  });

  it('keeps a way to separate names without a price', () => {
    const half = makeData({ '2026-12': [item('saco lixo', 800), item('saco lixo forte', null, 2)] });
    const joinedHalf = answerPair(half, 'saco lixo', 'saco lixo forte', true, 1);
    expect(priceProducts(joinedHalf)[0]!.joined).toEqual([{ key: 'saco lixo forte', name: 'saco lixo forte' }]);
    expect(unpricedProducts(joinedHalf, priceProducts(joinedHalf))).toEqual([]);

    const none = answerPair(makeData({ '2026-12': [item('cafe po', null), item('cafe po forte', null, 2)] }), 'cafe po', 'cafe po forte', true, 1);
    expect(unpricedProducts(none, priceProducts(none))).toEqual([
      expect.objectContaining({ points: [], joined: [{ key: 'cafe po forte', name: 'cafe po forte' }] }),
    ]);
  });
});

describe('openedProduct', () => {
  const listedIn = (data: Data) => [...priceProducts(data), ...unpricedProducts(data, priceProducts(data))];
  const base = makeData({ '2026-12': [item('cafe', null), item('po de cafe', null, 2), item('moido', 900, 3, 'kg')] });
  const joined = answerPair(base, 'cafe', 'po de cafe', true, 1);
  const opened = listedIn(joined).find(({ points }) => !points.length)!;

  it('keeps an unpriced product open after its group is separated', () => {
    const apart = separateName(joined, 'po de cafe', 2);

    expect(openedProduct(listedIn(apart), opened)).toMatchObject({ name: opened.name, joined: [], points: [] });
  });

  it('follows an unpriced product into a priced row of another unit', () => {
    const kilo = joinPair(joined, opened.names[0]!.key, 'moido', 2);

    expect(openedProduct(listedIn(kilo), opened)).toMatchObject({ name: 'moido', unit: 'kg' });
  });
});

describe('variationAt', () => {
  it('compares with the previous month that has a price', () => {
    const points = priceProducts(makeData({ '2026-08': [item('Arroz', 700)], '2026-12': [item('Arroz', 650)] }))[0].points;

    expect(variationAt(points)).toEqual({ differenceCents: -50, since: '2026-08' });
    expect(variationAt(points, 0)).toBeNull();
  });
});

it('tells the last purchase month even without price, keeping the variation', () => {
  const [row] = priceProducts(
    makeData({
      '2025-11': [makeItem('café', { unitCents: 100 })],
      '2026-02': [makeItem('café', { unitCents: 150 })],
      '2026-12': [makeItem('café', { unitCents: null })],
    }),
  );

  expect(row).toMatchObject({ lastMonth: '2026-12' });
  expect(row!.points.map(({ month }) => month)).toEqual(['2025-11', '2026-02']);
  expect(variationAt(row!.points)).toEqual({ differenceCents: 50, since: '2025-11' });
});

describe('priceChanges', () => {
  it('compares with the previous month, like the price list, not with the same month', () => {
    const at = (id: string, month: '2026-11' | '2026-12', createdAt: number, unitCents: number) => ({
      id,
      month,
      number: createdAt,
      createdAt,
      items: [item('Café', unitCents, createdAt)],
    });
    const data = makeData(
      {},
      { purchases: { a: at('a', '2026-11', 1, 1000), b: at('b', '2026-12', 2, 1400), c: at('c', '2026-12', 3, 1700) } },
    );

    expect(priceChanges(data, 'c').get('Café-3-un')?.differenceCents).toBe(700);
    expect(variationAt(priceProducts(data)[0]!.points)).toEqual({ differenceCents: 700, since: '2026-11' });
  });

  it('compares each item with earlier purchases of the same size', () => {
    const data = makeData({
      '2026-11': [item('Saco lixo 30lt', 300), item('Saco lixo 100lt', 500), item('Leite', 600)],
      '2026-12': [item('Saco lixo 30lt', 350), item('Saco lixo 50lt', 400), item('Leite', 600), item('Café', 900)],
    });
    const current = Object.values(data.purchases).find((purchase) => purchase!.month === '2026-12')!;

    const changes = priceChanges(data, current.id);

    expect(current.items.map(({ id }) => changes.get(id)?.differenceCents)).toEqual([50, undefined, 0, undefined]);
    expect(priceChange(data, { name: 'Saco lixo 100lt', unit: 'un', unitCents: 450 }, current.id)?.differenceCents).toBe(-50);
  });
});
