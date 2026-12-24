import { addEntry, setEntryDone } from '../domain/list';
import { makeData, makeItem } from '../domain/testing';
import { suggest } from './suggestions';

const names = (data: Parameters<typeof suggest>[0], typed = '') => suggest(data, typed).map((item) => item.name);

test('pendente nunca comprado entra antes do histórico', () => {
  let data = makeData({ '2026-07': [makeItem('Café')] });
  data = addEntry(addEntry(data, 'Café', 1), 'Sabão', 2);
  data = setEntryDone(addEntry(data, 'Sal', 3), 'sal', true, 4);
  expect(names(data)).toEqual(['Sabão', 'Café']);
  expect(suggest(data, 'sab')[0]).toMatchObject({ unit: 'un', quantityMilli: 1000, unitCents: null });
});

test('mesmo filtro e no máximo 4 da lista', () => {
  let data = makeData({ '2026-07': [makeItem('Café')] });
  for (let index = 1; index <= 9; index += 1) data = addEntry(data, `Item ${index}`, index);
  expect(names(data)).toEqual(['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Café']);
  expect(names(data, 'item 9')).toEqual([]);
  expect(names(data, 'caf')).toEqual(['Café']);
});
