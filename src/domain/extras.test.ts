import { addPurchase, createPurchase, emptyData, finishPurchase, readData, setBudget, setPaid, addItems } from './data';
import { addEntry, listEntries, removeEntry, setEntryDone } from './list';
import { mergeData } from './merge';
import { budgetStatus, paidStatus } from './money';
import { priceChange, priceHistory } from './prices';
import { listText, purchaseText } from './share';
import { makeData, makeItem } from './testing';
import type { Data } from './types';
import { addUsualItems, usualItems } from './usual';

function shopping(): { data: Data; id: string } {
  const purchase = createPurchase('2026-08', 1);
  const data = addItems(addPurchase(emptyData(), purchase), purchase.id, [makeItem('Café', { unitCents: 500 })]);
  return { data, id: purchase.id };
}

test('orçamento e valor pago: resto, estouro e diferença', () => {
  const { data, id } = shopping();
  expect(budgetStatus(data.purchases[id]!)).toBeNull();
  expect(budgetStatus(setBudget(data, id, 400).purchases[id]!)!.leftCents).toBe(-100);
  const paid = setPaid(finishPurchase(data, id), id, 550);
  expect(paidStatus(paid.purchases[id]!)!.differenceCents).toBe(50);
  expect(() => setBudget(data, id, -1)).toThrow('Valor inválido');
});

test('orçamento e valor pago são lidos de volta e dados antigos continuam íntegros', () => {
  const { data, id } = shopping();
  const next = setPaid(setBudget(data, id, 400, 2), id, 500, 3);
  expect(readData(JSON.parse(JSON.stringify(next)))).toEqual({ data: next, lossless: true });
  expect(readData(data).lossless).toBe(true);
});

test('na junção vence o valor mais recente, inclusive o apagado', () => {
  const { data, id } = shopping();
  const old = setBudget(data, id, 400, 10);
  const cleared = setBudget(old, id, null, 20);
  expect(mergeData(cleared, old).purchases[id]!.budget).toEqual({ at: 20, cents: null });
  expect(mergeData(old, cleared).purchases[id]!.budget).toEqual({ at: 20, cents: null });
  expect(mergeData(data, setPaid(data, id, 500, 5)).purchases[id]!.paid).toEqual({ at: 5, cents: 500 });
});

const history = () =>
  makeData({
    '2026-05': [makeItem('Arroz', { unit: 'kg', unitCents: 500 })],
    '2026-06': [makeItem('Arroz', { unit: 'un', unitCents: 900 })],
    '2026-07': [makeItem('arroz', { unit: 'g', unitCents: 600 })],
    '2026-08': [makeItem('Arroz', { unit: 'kg', unitCents: 700 })],
  });

test('compara com a compra anterior na mesma unidade', () => {
  const draft = { name: 'Arroz', unit: 'kg' as const, unitCents: 700 };
  expect(priceChange(history(), draft, '2026-08')).toEqual({ previousCents: 600, differenceCents: 100, month: '2026-07' });
  expect(priceChange(history(), draft, '2026-05')).toBeNull();
  expect(priceChange(history(), { ...draft, unitCents: null })).toBeNull();
});

test('histórico traz um preço por mês, só os últimos', () => {
  expect(priceHistory(history(), { name: 'Arroz', unit: 'kg' }, 2)).toEqual([
    { month: '2026-07', unitCents: 600 },
    { month: '2026-08', unitCents: 700 },
  ]);
});

test('monta a lista de costume sem duplicar nem desmarcar', () => {
  const items = [makeItem('Café'), makeItem('Leite'), makeItem('Sal')];
  let data = makeData({ '2026-06': items, '2026-07': items });
  data = setEntryDone(addEntry(data, 'café', 1), 'cafe', true, 2);
  data = removeEntry(addEntry(data, 'Sal', 3), 'sal', 4);
  expect(usualItems(data, '2026-08').sort()).toEqual(['Leite', 'Sal']);
  const filled = addUsualItems(data, '2026-08', 10);
  expect(listEntries(filled).map((entry) => entry.done)).toEqual([false, false, true]);
  expect(addUsualItems(filled, '2026-08', 11)).toBe(filled);
});

test('texto para compartilhar', () => {
  expect(listText(emptyData())).toBeNull();
  expect(listText(addEntry(emptyData(), 'Café', 1))).toBe('Lista de compras (1 item)\n\n- Café');
  expect(listText(addEntry(addEntry(emptyData(), 'Café', 1), 'Sal', 2))).toBe('Lista de compras (2 itens)\n\n- Café\n- Sal');
  const { data, id } = shopping();
  expect(purchaseText(setPaid(data, id, 550).purchases[id]!)).toBe(
    'Compra 1 de agosto de 2026\n- Café (1 un): R$ 5,00\n\nTotal: R$ 5,00\nPago no caixa: R$ 5,50',
  );
});
