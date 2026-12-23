import {
  addItems, addPurchase, createItem, createPurchase, dismissMissing, emptyData, emptyPurchase, finishPurchase, isFinished, monthItems, openPurchase,
  purchaseName, purchasesOf, readData, removeItem, removePurchase, renamePurchase, reopenPurchase, restoreItem, restoreMissing,
  updateItem,
} from './data';
import { makeData, makeItem } from './testing';

const saved = (data: unknown) => JSON.parse(JSON.stringify(data));
const withCoffee = () => makeData({ '2026-08': [makeItem('Café')] });

test('adiciona, edita e remove sem mudar o original', () => {
  const start = makeData({ '2026-08': [] });
  const added = addItems(start, '2026-08', [makeItem('Café')]);
  const edited = updateItem(added, '2026-08', makeItem('Café', { unitCents: 500 }));

  expect(monthItems(edited, '2026-08')[0].unitCents).toBe(500);
  expect(monthItems(removeItem(edited, '2026-08', 'Café'), '2026-08')).toEqual([]);
  expect(monthItems(start, '2026-08')).toEqual([]);
});

test('desfazer a exclusão devolve o item ao mesmo lugar', () => {
  const items = ['Café', 'Leite', 'Sal'].map((name) => makeItem(name));
  const added = makeData({ '2026-08': items });
  const restored = restoreItem(removeItem(added, '2026-08', 'Leite'), '2026-08', items[1], 1);

  const back = monthItems(restored, '2026-08');
  expect(back.map((item) => item.name)).toEqual(['Café', 'Leite', 'Sal']);
  expect(back[1].id).not.toBe('Leite');
  expect(restored.removed).toEqual(['Leite']);
});

test('várias compras no mês, numeradas sem reaproveitar número', () => {
  const [first, second, third] = [1, 2, 3].map((now) => createPurchase('2026-08', now));
  const two = addPurchase(addPurchase(emptyData(), first), second);
  const after = addPurchase(removePurchase(two, second.id), third);

  expect(purchasesOf(two, '2026-08').map(purchaseName)).toEqual(['Compra 1', 'Compra 2']);
  expect(purchasesOf(after, '2026-08').map(purchaseName)).toEqual(['Compra 1', 'Compra 3']);
  expect(purchaseName(renamePurchase(two, first.id, ' Feira ').purchases[first.id]!)).toBe('Feira');
});

test('acha a compra vazia do mês para reaproveitar', () => {
  const second = createPurchase('2026-08', 2);
  expect(emptyPurchase(withCoffee(), '2026-08')).toBeUndefined();
  expect(emptyPurchase(addPurchase(withCoffee(), second), '2026-08')!.id).toBe(second.id);
});

test('o mês soma todas as compras e cada uma finaliza sozinha', () => {
  const second = createPurchase('2026-08', 2);
  const data = addItems(addPurchase(withCoffee(), second), second.id, [makeItem('Sal')]);
  const finished = finishPurchase(data, second.id, 5);

  expect(monthItems(finished, '2026-08').map((item) => item.name)).toEqual(['Café', 'Sal']);
  expect(openPurchase(finished, '2026-08')!.id).toBe('2026-08');
});

test('recusa item inválido e compra que não existe', () => {
  const invalid = makeItem('x', { quantityMilli: 0 });
  expect(() => addItems(withCoffee(), '2026-08', [invalid])).toThrow();
  expect(() => addItems(emptyData(), 'nada', [makeItem('Sal')])).toThrow('não encontrada');
});

test('cria item com nome aparado e id', () => {
  const item = createItem({ name: ' Café ', quantityMilli: 1000, unit: 'un', unitCents: null }, 10);
  expect(item).toMatchObject({ name: 'Café', createdAt: 10 });
  expect(item.id).toBeTruthy();
});

test('migra o formato de um registro por mês sem perder nada', () => {
  const result = readData({
    version: 1,
    months: { '2026-07': [makeItem('Sal', { createdAt: 7 }), makeItem('Café', { createdAt: 3 })], '2026-08': [] },
    finished: { '2026-07': { at: 9, done: true } },
    dismissed: { '2026-08': ['sal'] },
    removed: ['x'],
  });

  expect(result.lossless).toBe(true);
  expect(result.data).toMatchObject({ version: 2, dismissed: { '2026-08': ['sal'] }, removed: ['x'] });
  expect(result.data.purchases['2026-07']).toEqual({
    id: '2026-07',
    month: '2026-07',
    number: 1,
    createdAt: 3,
    items: [makeItem('Sal', { createdAt: 7 }), makeItem('Café', { createdAt: 3 })],
    finished: { at: 9, done: true },
  });
  expect(result.data.purchases['2026-08']).toMatchObject({ number: 1, items: [] });
  expect(result.data.lastNumber).toEqual({ '2026-07': 1, '2026-08': 1 });
  expect(readData(saved(result.data))).toEqual({ data: result.data, lossless: true });
});

test('descarta só o que está inválido na leitura', () => {
  const result = readData({
    version: 1,
    months: { '2026-08': [makeItem('Café'), { name: 'ruim' }], errado: [] },
  });
  expect(result.lossless).toBe(false);
  expect(Object.keys(result.data.purchases)).toEqual(['2026-08']);
  expect(monthItems(result.data, '2026-08')).toEqual([makeItem('Café')]);
});

test('"Este mês não" persiste na leitura e pode ser desfeito', () => {
  const dismissed = dismissMissing(emptyData(), '2026-08', 'cafe');
  expect(readData(saved(dismissed))).toEqual({ data: dismissed, lossless: true });
  expect(restoreMissing(dismissed, '2026-08', 'cafe').dismissed).toEqual({ '2026-08': [] });
});

test('lembra o que foi excluído', () => {
  const removed = removeItem(withCoffee(), '2026-08', 'Café');
  expect(removed.removed).toEqual(['Café']);
  expect(removePurchase(withCoffee(), '2026-08').removed).toEqual(['2026-08', 'Café']);
});

test('compra finalizada fica só leitura até reabrir', () => {
  const finished = finishPurchase(withCoffee(), '2026-08', 5);

  expect(isFinished(finished.purchases['2026-08'])).toBe(true);
  expect(() => addItems(finished, '2026-08', [makeItem('Sal')])).toThrow('finalizada');
  expect(() => updateItem(finished, '2026-08', makeItem('Café'))).toThrow('finalizada');
  expect(() => removeItem(finished, '2026-08', 'Café')).toThrow('finalizada');
  expect(readData(saved(finished))).toEqual({ data: finished, lossless: true });

  const reopened = reopenPurchase(finished, '2026-08');
  expect(reopened.purchases['2026-08']!.finished).toMatchObject({ done: false });
  expect(reopened.purchases['2026-08']!.finished!.at).toBeGreaterThan(5);
  expect(monthItems(removeItem(reopened, '2026-08', 'Café'), '2026-08')).toEqual([]);
});

test('não finaliza compra vazia', () => {
  const empty = makeData({ '2026-08': [] });
  expect(finishPurchase(empty, '2026-08')).toBe(empty);
});
