import AsyncStorage from '@react-native-async-storage/async-storage';

import { addItems, addPurchase, createPurchase, monthItems } from '../domain/data';
import { makeItem } from '../domain/testing';
import { BACKUP_KEY, loadData, loadState, STORAGE_KEY, updateData } from './repository';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(() => AsyncStorage.clear());

test('grava em fila sem perder itens', async () => {
  const purchase = createPurchase('2026-08');
  await updateData((data) => addPurchase(data, purchase));
  await Promise.all(
    ['Café', 'Leite'].map((name) => updateData((data) => addItems(data, purchase.id, [makeItem(name)]))),
  );
  expect(monthItems(await loadData(), '2026-08')).toHaveLength(2);
});

test('guarda o original antes de converter o formato antigo', async () => {
  const old = JSON.stringify({ version: 1, months: { '2026-08': [makeItem('Café')] } });
  await AsyncStorage.setItem(STORAGE_KEY, old);
  expect((await loadState()).recovered).toBe(false);
  await updateData((data) => data);
  expect(await AsyncStorage.getItem(BACKUP_KEY)).toBe(old);
  expect(monthItems(await loadData(), '2026-08')).toEqual([makeItem('Café')]);
});

test('guarda cópia do conteúdo ilegível antes de começar do zero', async () => {
  await AsyncStorage.setItem(STORAGE_KEY, '{quebrado');
  expect((await loadData()).purchases).toEqual({});
  expect(await AsyncStorage.getItem(BACKUP_KEY)).toBe('{quebrado');
});

test('não sobrescreve cópia anterior nem repete a mesma, e avisa', async () => {
  await AsyncStorage.setItem(STORAGE_KEY, '{primeiro');
  await loadState();
  await AsyncStorage.setItem(STORAGE_KEY, '{segundo');
  await loadState();
  expect((await loadState()).recovered).toBe(true);
  expect(await AsyncStorage.getItem(BACKUP_KEY)).toBe('{primeiro');
  expect(await AsyncStorage.getItem(`${BACKUP_KEY}:2`)).toBe('{segundo');
  expect(await AsyncStorage.getItem(`${BACKUP_KEY}:3`)).toBeNull();
});

test('uma falha não trava a fila', async () => {
  await expect(updateData(() => { throw new Error('falhou'); })).rejects.toThrow('falhou');
  await expect(loadData()).resolves.toMatchObject({ version: 2 });
});

test('não regrava quando a mudança não altera nada', async () => {
  await updateData((data) => addPurchase(data, createPurchase('2026-08')));
  const setItem = jest.mocked(AsyncStorage.setItem);
  setItem.mockClear();
  await updateData((data) => data);
  await updateData((data) => ({ ...data }));
  expect(setItem).not.toHaveBeenCalled();
});
