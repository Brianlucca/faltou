import { addItems, addPurchase, createPurchase, emptyData, readData, removeItem, removePurchase, restoreItem } from './data';
import {
  addEntry,
  clearDone,
  listEntries,
  mergeList,
  nameTaken,
  readList,
  removeEntry,
  renameEntry,
  revertList,
  restoreEntry,
  sameList,
  setEntryDone,
  tickEntry,
  tickedBy,
  tickList,
  type List,
} from './list';
import { makeItem } from './testing';
import type { Data, ListEntry } from './types';

const NOW = new Date(2026, 7, 10).getTime();

const entry = (patch: Partial<ListEntry> = {}): ListEntry => ({
  id: 'cafe',
  name: 'Café',
  createdAt: 1,
  updatedAt: 1,
  done: false,
  ...patch,
});

const names = (data: Data) => listEntries(data).map(({ name, done }) => [name, done]);

function shopping(): { data: Data; id: string } {
  const purchase = createPurchase('2026-08', NOW);
  const listed = addEntry(addEntry(emptyData(), 'Café', 1), 'Leite', 2);
  return { data: addPurchase(listed, purchase), id: purchase.id };
}

test('o mesmo nome é uma entrada só e volta como pendente', () => {
  let data = addEntry(emptyData(), ' Café ', 1);
  expect(addEntry(data, 'cafe', 2)).toBe(data);
  data = addEntry(setEntryDone(data, 'cafe', true, 3), 'Café', 4);
  expect(names(data)).toEqual([['Café', false]]);
  data = removeEntry(data, 'cafe', 5);
  expect(listEntries(data)).toEqual([]);
  expect(names(addEntry(data, 'Café', 6))).toEqual([['Café', false]]);
});

test('ignora nome vazio ou reservado pela nuvem', () => {
  expect(addEntry(emptyData(), '  ')).toEqual(emptyData());
  expect(addEntry(emptyData(), '____')).toEqual(emptyData());
  expect(listEntries(addEntry(emptyData(), 'constructor', 1))).toHaveLength(1);
});

test('o instante da mudança sempre avança', () => {
  const data = setEntryDone(addEntry(emptyData(), 'Café', 100), 'cafe', true, 50);
  expect(data.list!.cafe!.updatedAt).toBe(101);
});

test('limpar marcados exclui e restaurar devolve', () => {
  let data = setEntryDone(addEntry(addEntry(emptyData(), 'Café', 1), 'Leite', 2), 'cafe', true, 3);
  data = clearDone(data, 4);
  expect(names(data)).toEqual([['Leite', false]]);
  expect(names(restoreEntry(data, 'cafe', 5))).toEqual([['Leite', false], ['Café', true]]);
});

test('comprar no mês atual marca, excluir desmarca e desfazer marca de novo', () => {
  const { data, id } = shopping();
  const item = makeItem('Café');
  const bought = addItems(data, id, [item], NOW);
  expect(names(bought)).toEqual([['Leite', false], ['Café', true]]);
  expect(bought.list!.cafe!.doneBy).toBe(item.id);
  const removed = removeItem(bought, id, item.id);
  expect(names(removed)).toEqual([['Café', false], ['Leite', false]]);
  expect(names(restoreItem(removed, id, item, 0))).toContainEqual(['Café', false]);
  expect(names(removePurchase(bought, id))).toEqual([['Café', false], ['Leite', false]]);
});

test('compra de outro mês não marca', () => {
  const { data, id } = shopping();
  const later = new Date(2026, 8, 1).getTime();
  expect(names(addItems(data, id, [makeItem('Café')], later))).toContainEqual(['Café', false]);
});

test('excluir o item não desmarca o que foi marcado à mão', () => {
  const { data, id } = shopping();
  const marked = setEntryDone(tickList(data, [], NOW), 'cafe', true, NOW);
  const bought = addItems(marked, id, [makeItem('Café')], NOW);
  expect(names(removeItem(bought, id, 'Café'))).toContainEqual(['Café', true]);
});

test('na junção vence o mais recente; no empate, excluído, marcado e por fim o aparelho', () => {
  const pick = (local: Partial<ListEntry>, remote: Partial<ListEntry>) =>
    mergeList({ cafe: entry(local) }, { cafe: entry(remote) }).cafe;
  expect(pick({ updatedAt: 2 }, { updatedAt: 3, name: 'nuvem' })!.name).toBe('nuvem');
  expect(pick({ updatedAt: 3 }, { updatedAt: 2, name: 'nuvem' })!.name).toBe('Café');
  expect(pick({ done: true }, { deleted: true })!.deleted).toBe(true);
  expect(pick({}, { done: true })!.done).toBe(true);
  expect(pick({ name: 'local' }, { name: 'nuvem' })!.name).toBe('local');
});

test('a comparação não depende da ordem das chaves', () => {
  const a: List = { cafe: entry(), leite: entry({ id: 'leite' }) };
  const reversed: List = { leite: { done: false, updatedAt: 1, createdAt: 1, name: 'Café', id: 'leite' }, cafe: entry() };
  expect(sameList(a, reversed)).toBe(true);
  expect(sameList(a, { cafe: entry() })).toBe(false);
  expect(sameList(a, { ...a, cafe: entry({ done: true }) })).toBe(false);
});

test('a lista salva no aparelho é lida de volta', () => {
  const data = removeEntry(addEntry(emptyData(), 'Café', 1), 'cafe', 2);
  expect(readData(JSON.parse(JSON.stringify(data)))).toEqual({ data, lossless: true });
  expect(readData({ version: 2, purchases: {}, list: { cafe: { id: 'cafe' } } }).lossless).toBe(false);
  expect(readList({ cafe: 1 }).unreadable).toEqual({ cafe: 1 });
});

test('editar um item mantém marcado, posição e permite desfazer', () => {
  let before = addEntry(addEntry(emptyData(), 'Arroz', 1), 'Leite', 2);
  before = setEntryDone(before, 'arroz', true, 3);

  const after = renameEntry(before, 'arroz', 'Feijão', 4);
  const shown = (data: typeof after) => listEntries(data).map(({ name, done }) => [name, done]);

  expect(shown(after)).toEqual([['Leite', false], ['Feijão', true]]);
  expect(shown(revertList(after, before, after, 5))).toEqual([['Leite', false], ['Arroz', true]]);
  expect(shown(renameEntry(before, 'leite', 'Leites', 4))).toContainEqual(['Leites', false]);
  expect(renameEntry(before, 'leite', 'arroz', 4)).toBe(before);
  expect(nameTaken(before, 'leite', 'arroz')).toBe(true);
  expect(mergeList(before.list, after.list).arroz?.deleted).toBe(true);
});

test('escolhido pela lista marca com a marca no nome, e desfazer a exclusão marca de novo', () => {
  const { data, id } = shopping();
  const item = makeItem('Café Pilão 500g');
  const bought = tickEntry(addItems(data, id, [item], NOW), 'cafe', item, NOW);
  expect(names(bought)).toContainEqual(['Café', true]);
  const ticked = tickedBy(bought, item.id);
  const removed = removeItem(bought, id, item.id);
  expect(names(removed)).toContainEqual(['Café', false]);
  const restored = restoreItem(removed, id, item, 0, ticked, NOW);
  expect(names(restored)).toContainEqual(['Café', true]);
  expect(restored.list!.cafe!.doneBy).toBe(restored.purchases[id]!.items[0]!.id);
});

test('escolhido pela lista não marca se o nome virou outro', () => {
  const { data } = shopping();
  for (const name of ['Leite', 'Pilão', 'Cafeteira', 'Filtro de café']) {
    expect(tickEntry(data, 'cafe', makeItem(name), NOW)).toBe(data);
  }
});
