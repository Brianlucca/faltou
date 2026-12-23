import { addItems, addPurchase, createPurchase, emptyData, monthItems, renamePurchase, replaceItems, setBudget, setPaid, undoReplace } from './data';
import { addEntry, listEntries } from './list';
import { mergeData } from './merge';
import { makeItem } from './testing';
import type { Data } from './types';

const MONTH = '2026-08';
const NOW = new Date(2026, 7, 10).getTime();

const copy = (data: Data): Data => JSON.parse(JSON.stringify(data));
const names = (data: Data) => monthItems(data, MONTH).map((item) => item.name);
const ticks = (data: Data) => listEntries(data).map(({ name, done }) => [name, done]);

const imported = [makeItem('Café', { id: 'cupom-cafe' }), makeItem('Arroz', { id: 'cupom-arroz' })];
const importedIds = imported.map((item) => item.id);

function noted() {
  const purchase = createPurchase(MONTH, 1);
  let data = addEntry(addEntry(addEntry(emptyData(), 'Café', 1), 'Leite', 2), 'Arroz', 3);
  data = addItems(addPurchase(data, purchase), purchase.id, [makeItem('Café'), makeItem('Leite')], NOW);
  data = setPaid(setBudget(renamePurchase(data, purchase.id, 'Feira'), purchase.id, 400, 2), purchase.id, 500, 3);
  return { data, id: purchase.id };
}

test('troca os anotados pelos do cupom e preserva nome, orçamento e pago', () => {
  const { data, id } = noted();
  const next = replaceItems(data, id, imported, NOW);
  expect(names(next)).toEqual(['Café', 'Arroz']);
  expect(next.purchases[id]).toMatchObject({ name: 'Feira', budget: { cents: 400 }, paid: { cents: 500 } });
  expect(next.removed).toEqual(['Café', 'Leite']);
});

test('a troca não desmarca a lista e marca o que veio só no cupom', () => {
  const { data, id } = noted();
  const next = replaceItems(data, id, imported, NOW);
  expect(ticks(next)).toEqual([['Café', true], ['Leite', true], ['Arroz', true]]);
  expect(next.list!.cafe!.doneBy).toBe('cupom-cafe');
});

test('trocou, sincronizou, os antigos não voltam', () => {
  const { data, id } = noted();
  const cloud = copy(data);
  const phone = mergeData(replaceItems(data, id, imported, NOW), cloud);
  expect(names(phone)).toEqual(['Café', 'Arroz']);
  expect(names(mergeData(cloud, copy(phone)))).toEqual(['Café', 'Arroz']);
});

test('desfazer depois de sincronizado devolve os anotados e tira os importados', () => {
  const { data, id } = noted();
  const replaced = replaceItems(data, id, imported, NOW);
  const cloud = copy(replaced);
  const undone = undoReplace(replaced, id, data.purchases[id]!.items, importedIds, NOW + 1);
  expect(names(mergeData(undone, cloud))).toEqual(['Café', 'Leite']);
  expect(names(mergeData(cloud, copy(undone)))).toEqual(['Café', 'Leite']);
  expect(ticks(undone)).toEqual([['Arroz', false], ['Café', true], ['Leite', true]]);
});

test('desfazer mantém o que entrou depois da troca', () => {
  const { data, id } = noted();
  const later = addItems(replaceItems(data, id, imported, NOW), id, [makeItem('Sal')], NOW);
  const undone = undoReplace(later, id, data.purchases[id]!.items, importedIds, NOW);
  expect(names(undone)).toEqual(['Sal', 'Café', 'Leite']);
});
