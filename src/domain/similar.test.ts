import { answerPair } from './equivalence';
import { priceProducts } from './prices';
import { latestByName, otherRows, sameChoices, similarBought, sortChoices, suggestPairs } from './similar';
import { makeData, makeItem } from './testing';
import type { Item, Unit } from './types';

const item = (name: string, unit: Unit = 'un', unitCents = 100) => makeItem(name, { id: `${name}-${unit}`, unit, unitCents });
const apart = (first: Item, second: Item) => makeData({ '2026-11': [first], '2026-12': [second] });
const suggested = (first: string, second: string) => suggestPairs(apart(item(first), item(second))).length === 1;

describe('suggestPairs', () => {
  it.each([
    ['saco de lixo', 'saco lixo brasileirinho'],
    ['sc lixo', 'saco de lixo'],
    ['creme dental', 'crem dent'],
    ['LAVA LOUCA LIQ ESPUMIL 500ML M', 'lava louça'],
    ['saco de lixo', 'saco lixo forte 100L'],
    ['café', 'café pilão'],
    ['Cafés', 'café santa clara 500g'],
  ])('suggests %s and %s', (first, second) => {
    expect(suggested(first, second)).toBe(true);
  });

  it.each([
    ['leite', 'leite condensado'],
    ['leite ninho', 'leite ninho condensado'],
    ['arroz tio joao', 'arroz tio joao integral'],
    ['leite italac', 'leite italac desn'],
    ['suco uva 1L', 'suco uva 2L'],
    ['lava louca espumil 500ml', 'lava louça 1L'],
    ['molho tomate', 'extrato tomate'],
    ['leite', 'creme de leite'],
    ['pilão', 'café pilão'],
    ['caf', 'café pilão'],
    ['leite', 'leite po'],
  ])('does not suggest %s and %s', (first, second) => {
    expect(suggested(first, second)).toBe(false);
  });

  it('needs a price unit in common', () => {
    expect(suggestPairs(apart(item('peito frango', 'kg'), item('peito frango sadia', 'un')))).toEqual([]);
  });

  it('does not suggest names paid differently in the same purchase', () => {
    const data = makeData({ '2026-12': [item('saco lixo'), item('saco lixo forte', 'un', 200)] });

    expect(suggestPairs(data)).toEqual([]);
  });

  it('does not ask again, directly or through a group marked different', () => {
    const data = makeData({
      '2026-11': [item('saco lixo')],
      '2026-12': [item('saco lixo forte')],
      '2026-10': [item('saco lixo azul')],
    });
    const answered = answerPair(answerPair(data, 'saco lixo', 'saco lixo forte', true, 1), 'saco lixo', 'saco lixo azul', false, 2);

    expect(suggestPairs(data).length).toBeGreaterThan(0);
    expect(suggestPairs(answered)).toEqual([]);
  });
});

describe('sameChoices', () => {
  const choices = (data: ReturnType<typeof apart>, key: string, unit: Unit = 'un', size = '') =>
    sameChoices(data)(key, { unit, size }).map(({ name, blocked }) => [name, blocked]);

  it('lets any other product with the same price unit join, however different the name', () => {
    expect(choices(apart(item('bombril'), item('esponja de aço')), 'bombril')).toEqual([['esponja de aço', undefined]]);
  });

  it('lists a product of another unit as blocked', () => {
    expect(choices(apart(item('frango', 'kg'), item('peito sadia')), 'frango', 'kg')).toEqual([['peito sadia', 'unit']]);
  });

  it('blocks another size, reading LT as litres', () => {
    const data = makeData({
      '2026-12': [item('coca 2,5l'), item('saco 100LT'), item('pepsi 2,5l'), item('esponja'), item('sabao 2em1')],
    });

    expect(Object.fromEntries(choices(data, 'coca', 'un', '2.5l'))).toEqual({
      'saco 100LT': 'size',
      'pepsi 2,5l': undefined,
      esponja: undefined,
      'sabao 2em1': undefined,
    });
  });

  it('shows the name of the matching size', () => {
    const data = makeData({ '2026-11': [item('coca 2l'), item('pepsi 2l')], '2026-12': [item('pepsi 500ml')] });

    expect(choices(data, 'coca', 'un', '2l')).toEqual([['pepsi 2l', undefined]]);
  });

  it('blocks a sizeless name when the product has two sizes', () => {
    const data = makeData({ '2026-11': [item('arroz 1kg'), item('tio joao')], '2026-12': [item('arroz 5kg')] });

    expect(choices(data, 'arroz', 'un', '1kg')).toEqual([['tio joao', 'nosize']]);
  });

  it('ignores sizes in kg and L rows and outside a price row', () => {
    const data = apart(item('suco 1L', 'L'), item('nectar 2L', 'L'));

    expect(choices(data, 'suco', 'L')).toEqual([['nectar 2L', undefined]]);
    expect(sameChoices(data)('suco').map(({ blocked }) => blocked)).toEqual([undefined]);
  });

  it('lists a joined group once and never the own group', () => {
    const data = makeData({ '2026-11': [item('bombril'), item('la de aço')], '2026-12': [item('esponja')] });
    const joined = answerPair(data, 'bombril', 'la de aco', true, 1);

    expect(choices(joined, 'bombril')).toEqual([['esponja', undefined]]);
    expect(choices(joined, 'esponja')).toHaveLength(1);
  });

  it('marks the names the person said are different, joinable or not', () => {
    const data = answerPair(apart(item('bombril'), item('esponja')), 'bombril', 'esponja', false, 1);

    expect(sameChoices(data)('bombril')).toEqual([expect.objectContaining({ name: 'esponja', separated: true })]);
    expect(sameChoices(data)('esponja', { unit: 'kg', size: '' })[0]).toMatchObject({ separated: true, blocked: 'unit' });
  });

  it('tells the month of the last purchase, priced or not', () => {
    const data = makeData({
      '2025-10': [item('banana', 'un', 0)],
      '2026-09': [item('sabão', 'un', 200)],
      '2026-11': [item('sabão', 'un', 0)],
      '2026-12': [item('arroz')],
    });

    expect(sameChoices(data)('arroz')).toEqual([
      expect.objectContaining({ name: 'banana', unitCents: null, lastMonth: '2025-10' }),
      expect.objectContaining({ name: 'sabão', unitCents: 200, month: '2026-09', lastMonth: '2026-11' }),
    ]);
  });

  it('keeps the price of a joined group when the newer name has none', () => {
    const data = answerPair(
      makeData({
        '2026-10': [item('bombril 8un', 'un', 300)],
        '2026-11': [item('la de aco 8un', 'un', 0)],
        '2026-12': [item('arroz')],
      }),
      'bombril',
      'la de aco',
      true,
      1,
    );

    for (const row of [undefined, { unit: 'un' as const, size: '8un' }]) {
      const group = sameChoices(data)('arroz', row)[0];
      expect(group).toMatchObject({ unitCents: 300, month: '2026-10', lastMonth: '2026-11' });
    }
  });

  it('gives each side of a suggestion its last purchase month', () => {
    const data = makeData({ '2026-10': [item('saco lixo', 'un', 900)], '2026-11': [item('saco lixo', 'un', 0)], '2026-12': [item('saco lixo forte')] });

    expect(suggestPairs(data)[0]?.first).toMatchObject({ unitCents: 900, month: '2026-10', lastMonth: '2026-11' });
  });

  it('keeps the last price and month of each name on its own', () => {
    const data = makeData({ '2026-10': [item('bombril', 'un', 300)], '2026-11': [item('bombril', 'un', 0)] });

    expect(latestByName(data).get('bombril')).toMatchObject({ unitCents: 300, month: '2026-10', lastMonth: '2026-11' });
  });

  it('does not read a single unit count as a size', () => {
    const data = apart(item('coca 2,5l'), item('Espj Multiuso Dona Faxina1un'));

    expect(sameChoices(data)('coca', { unit: 'un', size: '2.5l' })[0]?.blocked).toBeUndefined();
    expect(suggested('esponja multiuso1un', 'esponja multiuso dona')).toBe(true);
    expect(suggested('esponja multiuso 1un', 'esponja multiuso dona 3un')).toBe(true);
    expect(suggested('arroz 1kg', 'arroz 5kg')).toBe(false);
    expect(suggested('ovos 6un', 'ovos 12un')).toBe(false);
  });

  it('puts separated names first and blocked ones last, even if separated', () => {
    const choice = (name: string, separated: boolean, blocked?: 'size') => ({ key: name, name, unit: 'un' as const, unitCents: null, month: '2026-12' as const, lastMonth: '2026-12' as const, separated, blocked });
    const sorted = sortChoices([choice('d', true, 'size'), choice('c', false, 'size'), choice('b', false), choice('a', true)]);

    expect(sorted.map(({ name }) => name)).toEqual(['a', 'b', 'd', 'c']);
  });

  it('lists the other sizes of the same name as blocked rows', () => {
    const rows = priceProducts(makeData({ '2026-12': [item('coca 2l'), item('coca 500ml', 'un', 50)] }));
    const open = rows.find(({ variant }) => variant === 'un|2l')!;

    expect(otherRows(rows, open)).toEqual([expect.objectContaining({ name: 'coca 500ml', blocked: 'size' })]);
  });
});

describe('similarBought', () => {
  const data = makeData({
    '2026-10': [item('café'), item('sabão')],
    '2026-11': [item('café'), item('sabão')],
    '2026-12': [item('café pilão', 'pct')],
  });

  it('points a missing item to the similar name bought in the month, in any unit', () => {
    const found = similarBought(data, '2026-12');

    expect([...found.keys()]).toEqual(['cafe']);
    expect(found.get('cafe')?.name).toBe('café pilão');
    expect(suggestPairs(data)).toEqual([]);
  });

  it('stays quiet after an answer or when the similar name was not bought', () => {
    expect(similarBought(answerPair(data, 'cafe', 'cafe pilao', false, 1), '2026-12').size).toBe(0);
    expect(similarBought(data, '2027-01').size).toBe(0);
  });
});

it('flags the choices that look like the product, also through a joined name', () => {
  const data = answerPair(
    makeData({
      '2026-11': [item('bombril'), item('detergente')],
      '2026-12': [item('saco lixo'), item('saco lixo brasileirinho')],
    }),
    'bombril',
    'saco lixo',
    true,
    1,
  );
  const similar = sameChoices(data)('bombril').filter((choice) => choice.similar);

  expect(similar.map(({ name }) => name)).toEqual(['saco lixo brasileirinho']);
});

describe('sameChoices together', () => {
  it('marks a name that shares a purchase with the open one', () => {
    const data = makeData({ '2026-12': [item('sc lixo'), item('saco de lixo')] });
    expect(sameChoices(data)('sc lixo')[0]?.together).toBe(true);
  });

  it('leaves names from different purchases unmarked', () => {
    const data = apart(item('sc lixo'), item('saco de lixo'));
    expect(sameChoices(data)('sc lixo')[0]?.together).toBe(false);
  });
});
