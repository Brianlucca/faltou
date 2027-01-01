import { joinPair } from './equivalence';
import {
  addEntry,
  addNames,
  alreadyListed,
  listEntries,
  moveTicks,
  pendingEntries,
  removeEntry,
  revertList,
  setEntryDone,
  tickedBy,
  tickList,
} from './list';
import { priciestItem } from './money';
import { cheaperByItem, cheaperElsewhere, cheaperInLastMonth, priceProducts } from './prices';
import { makeData, makeItem } from './testing';
import type { Data, Item, Purchase } from './types';

const item = (name: string, unitCents: number | null, unit: Item['unit'] = 'un', quantityMilli = 1000) =>
  makeItem(name, { id: `${name}-${unitCents}-${unit}`, unitCents, unit, quantityMilli });

const purchase = (id: string, createdAt: number, items: Item[], name?: string): Purchase => ({
  id,
  month: '2026-12',
  number: createdAt,
  createdAt,
  items,
  ...(name && { name }),
});

const withPurchases = (...purchases: Purchase[]): Data =>
  makeData({}, { purchases: Object.fromEntries(purchases.map((each) => [each.id, each])) });

describe('priciestItem', () => {
  it('picks the largest line, not the largest unit price', () => {
    const items = [item('Café', 2000), item('Leite', 600, 'un', 6000), item('Sal', null)];

    expect(priciestItem(items)?.name).toBe('Leite');
    expect(priciestItem([item('Sal', null)])).toBeUndefined();
  });
});

describe('addNames', () => {
  const open = (data: Data) => listEntries(data).filter((entry) => !entry.done).map((entry) => entry.name);

  it('adds only what is missing and reopens what was bought', () => {
    let data = addEntry(addEntry(makeData({}), 'Arroz', 1), 'Leite', 2);
    data = setEntryDone(data, 'leite', true, 3);

    const next = addNames(data, ['arroz', 'Leite', 'Café', 'café'], 4);

    expect(open(next)).toEqual(['Arroz', 'Leite', 'Café']);
    expect(addNames(next, ['Arroz', 'Café'], 5)).toBe(next);
  });

  it('reuses the entry of a joined name instead of adding a second one', () => {
    const data = setEntryDone(addEntry(makeData({}), 'Café Pilão', 1), 'cafe pilao', true, 2);

    const next = addNames(joinPair(data, 'cafe', 'cafe pilao', 3), ['Café'], 4);

    expect(open(next)).toEqual(['Café Pilão']);
    expect(listEntries(next)).toHaveLength(1);
  });

  it('undoes without touching what was changed later', () => {
    let before = setEntryDone(addEntry(makeData({}), 'Leite', 1), 'leite', true, 2);
    before = addEntry(before, 'Arroz', 3);
    const after = addNames(before, ['Leite', 'Café', 'Sal'], 4);

    const undone = revertList(removeEntry(after, 'sal', 5), before, after, 6);

    expect(listEntries(undone).map(({ name, done }) => [name, done])).toEqual([
      ['Arroz', false],
      ['Leite', true],
    ]);
  });
});

describe('cheaperElsewhere', () => {
  it('finds the lowest price of other purchases of the month', () => {
    const data = withPurchases(
      purchase('a', 1, [item('Leite', 500), item('Arroz 5kg', 2000), item('Carne', 4000, 'kg')], 'Mercado A'),
      purchase('b', 2, [item('Leite', 550), item('Arroz 1kg', 600), item('Carne', 3, 'g')]),
      purchase('c', 3, [item('Leite', 600), item('Arroz 5kg', 1900), item('Carne', 4500, 'kg')], 'Feira'),
    );

    expect(cheaperElsewhere(data, 'c')).toEqual([
      { key: 'carne|kg', name: 'Carne', unit: 'kg', differenceCents: 4497, market: undefined },
      { key: 'leite|un', name: 'Leite', unit: 'un', differenceCents: 100, market: 'Mercado A' },
    ]);
  });

  it('is quiet with a single purchase, another month or a higher price', () => {
    const alone = withPurchases(purchase('a', 1, [item('Leite', 500), item('Leite', 700)]));
    const other = withPurchases(purchase('a', 1, [item('Leite', 500)]), {
      ...purchase('b', 2, [item('Leite', 900)]),
      month: '2026-11',
    });

    expect(cheaperElsewhere(alone, 'a')).toEqual([]);
    expect(cheaperElsewhere(other, 'b')).toEqual([]);
  });

  it('finds the cheapest market of the last month, whichever was bought first', () => {
    const data = withPurchases(purchase('a', 1, [item('Leite', 500)], 'Mercado A'), purchase('b', 2, [item('Leite', 550)]));
    const reversed = withPurchases(purchase('a', 1, [item('Leite', 550)]), purchase('b', 2, [item('Leite', 500)], 'Extra'));

    expect(cheaperInLastMonth(data, priceProducts(data)[0]!)).toMatchObject({ differenceCents: 50, market: 'Mercado A' });
    expect(cheaperInLastMonth(reversed, priceProducts(reversed)[0]!)).toMatchObject({ differenceCents: 50, market: 'Extra' });
  });
});

describe('cheaperByItem', () => {
  it('marks which side paid less against another purchase of the month', () => {
    const paid = item('Arroz', 900);
    const salt = item('Sal', 200);
    const data = withPurchases(
      { ...purchase('a', 1, [item('Arroz', 600), item('Sal', 300)], 'Extra'), finished: { at: 5, done: true } },
      purchase('b', 2, [paid, salt]),
    );

    expect([...cheaperByItem(data, 'b')]).toEqual([
      [paid.id, { key: 'arroz|un', name: 'Arroz', unit: 'un', differenceCents: 300, market: 'Extra' }],
      [salt.id, { key: 'sal|un', name: 'Sal', unit: 'un', differenceCents: 100, market: 'Extra', here: true }],
    ]);
  });
});

describe('addNames com dois itens juntados na mesma compra', () => {
  const joined = () => joinPair(makeData({}), 'banana', 'teste', 1);
  const lines = (data: Data) => listEntries(data).map((entry) => [entry.name, entry.done]);
  const both = [['teste', false], ['Banana', false]];

  it('leva uma linha para cada um e não duplica ao tocar de novo', () => {
    const next = addNames(joined(), ['teste', 'Banana', 'banana 1kg'], 2);

    expect(lines(next)).toEqual(both);
    expect(addNames(next, ['teste', 'Banana'], 3)).toBe(next);
  });

  it('acrescenta o que falta quando o outro já está aberto na Lista', () => {
    const listed = addEntry(joined(), 'teste', 2);

    expect(lines(addNames(listed, ['teste', 'Banana'], 3))).toEqual(both);
    expect(addNames(listed, ['Banana'], 3)).toBe(listed);
  });

  it('reabre o marcado como comprado', () => {
    const bought = setEntryDone(addEntry(addEntry(joined(), 'teste', 2), 'Banana', 3), 'banana', true, 4);

    expect(lines(addNames(bought, ['teste', 'Banana'], 5))).toEqual(both);
  });

  it('traz de volta o excluído e o desfazer devolve como estava', () => {
    const before = removeEntry(addEntry(addEntry(joined(), 'teste', 2), 'Banana', 3), 'banana', 4);
    const after = addNames(before, ['teste', 'Banana'], 5);

    expect(listEntries(after).map((entry) => entry.name).sort()).toEqual(['Banana', 'teste']);
    expect(lines(revertList(after, before, after, 6))).toEqual([['teste', false]]);
  });
});

describe('marcação com dois itens juntados', () => {
  const NOW = new Date(2026, 11, 10).getTime();
  const buy = (data: Data, ...names: string[]) => tickList(data, names.map((name) => item(name, 100)), NOW);
  const done = (data: Data) =>
    Object.fromEntries(listEntries(data).map((entry) => [entry.name, entry.done]));
  const both = () => addEntry(addEntry(joinPair(makeData({}), 'banana', 'teste', 1), 'teste', 2), 'Banana', 3);

  it('marca só a linha de mesmo nome', () => {
    expect(done(buy(both(), 'teste'))).toEqual({ teste: true, Banana: false });
    expect(done(buy(buy(both(), 'teste'), 'teste'))).toEqual({ teste: true, Banana: false });
  });

  it('sem linha de mesmo nome marca pelo grupo, depois das linhas de mesmo nome', () => {
    const only = addEntry(joinPair(makeData({}), 'banana', 'teste', 1), 'Banana', 3);

    expect(done(buy(only, 'teste'))).toEqual({ Banana: true });
    expect(tickedBy(buy(only, 'teste', 'Banana'), 'Banana-100-un')).toEqual(['banana']);
  });

  it('mantém como pendente na compra a linha que a marcação não alcança', () => {
    const pending = (data: Data, ...names: string[]) =>
      pendingEntries(data, names.map((name) => item(name, 100))).map((entry) => entry.name);
    const only = addEntry(joinPair(makeData({}), 'banana', 'teste', 1), 'Banana', 3);

    expect(pending(buy(both(), 'teste'), 'teste')).toEqual(['Banana']);
    expect(pending(only, 'teste')).toEqual([]);
    expect(pending(only, 'Banana')).toEqual([]);
  });

  it('na troca do cupom a marca vai para o item de mesmo nome', () => {
    const bought = buy(both(), 'Banana');
    const heirs = [item('teste', 100), item('Banana', 200)];

    expect(tickedBy(moveTicks(bought, ['Banana-100-un'], heirs, NOW), 'Banana-200-un')).toEqual(['banana']);
  });
});

describe('alreadyListed', () => {
  it('diz quais não entraram porque já estavam abertos', () => {
    let data = addEntry(addEntry(makeData({}), 'Banana', 1), 'Leite', 2);
    data = setEntryDone(data, 'leite', true, 3);

    expect(alreadyListed(data, ['Banana', 'banana 1kg', 'Leite', 'Sal'])).toEqual(['Banana']);
    expect(alreadyListed(joinPair(data, 'banana', 'teste', 4), ['teste', 'Banana'])).toEqual(['Banana']);
    expect(alreadyListed(joinPair(data, 'banana', 'teste', 4), ['teste'])).toEqual(['teste']);
  });
});
