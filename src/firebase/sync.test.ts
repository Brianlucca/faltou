import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Firestore } from 'firebase/firestore';

import {
  addItems,
  addPurchase,
  createItem,
  createPurchase,
  dismissMissing,
  emptyData,
  finishPurchase,
  hidePurchase,
  monthItems,
  purchasesOf,
  removeItem,
  removePurchase,
  setBudget,
  showHidden,
  unhidePurchase,
  updateItem,
} from '../domain/data';
import { answerPair, forgetPair } from '../domain/equivalence';
import { addEntry } from '../domain/list';
import type { Data } from '../domain/types';
import { loadData, STORAGE_KEY, updateData } from '../storage/repository';
import { checkedRecently, startAccountCheck } from './accountCheck';
import { syncList } from './listSync';
import { syncPairs } from './pairsSync';
import { watchCloud } from './live';
import { syncData } from './sync';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockServer = new Map<string, string>();
const mockCount = { reads: 0, writes: 0 };
const mockRead = (path: string) => (mockServer.has(path) ? JSON.parse(mockServer.get(path)!) : undefined);
const mockDocs = (path: string) =>
  [...mockServer.keys()]
    .filter((key) => key.startsWith(`${path}/`))
    .map((key) => ({ id: key.slice(path.length + 1), data: () => mockRead(key) }));

jest.mock('firebase/firestore', () => ({
  doc: (_db: unknown, ...parts: string[]) => parts.join('/'),
  collection: (_db: unknown, ...parts: string[]) => parts.join('/'),
  getDocFromServer: async (path: string) => {
    mockCount.reads += 1;
    return { data: () => mockRead(path) };
  },
  getDocsFromServer: async (path: string) => {
    mockCount.reads += mockDocs(path).length;
    return { docs: mockDocs(path) };
  },
  onSnapshot: (path: string, _options: unknown, next: (snapshot: object) => void) => {
    next({ metadata: { fromCache: false, hasPendingWrites: false }, data: () => mockRead(path), docs: mockDocs(path) });
    return () => undefined;
  },
  runTransaction: async (_db: unknown, run: (transaction: object) => Promise<void>) =>
    run({
      get: async (path: string) => {
        mockCount.reads += 1;
        return { data: () => mockRead(path) };
      },
      set: (path: string, value: unknown) => {
        mockCount.writes += 1;
        mockServer.set(path, JSON.stringify(value));
      },
    }),
}));

const db = {} as Firestore;
type Phone = Record<string, string>;

async function on(phone: Phone, action: () => Promise<unknown>): Promise<Data> {
  await AsyncStorage.clear();
  for (const [key, value] of Object.entries(phone)) await AsyncStorage.setItem(key, value);
  await action();
  for (const key of await AsyncStorage.getAllKeys()) phone[key] = (await AsyncStorage.getItem(key))!;
  return loadData();
}

const sync = (phone: Phone) => on(phone, () => syncData(db, 'u1'));
const change = (phone: Phone, apply: (data: Data) => Data) => on(phone, () => updateData(apply));

async function pair() {
  mockServer.clear();
  const first: Phone = { [STORAGE_KEY]: JSON.stringify(emptyData()) };
  const second: Phone = { [STORAGE_KEY]: JSON.stringify(emptyData()) };
  const purchase = createPurchase('2026-08', 1);
  const coffee = createItem({ name: 'Café', quantityMilli: 1000, unit: 'un', unitCents: 500 }, 2);
  await change(first, (data) => addItems(addPurchase(data, purchase), purchase.id, [coffee]));
  await sync(first);
  await sync(second);
  return { first, second, id: purchase.id, coffee };
}

test('edição feita em um celular chega no outro', async () => {
  const { first, second, id, coffee } = await pair();
  await change(first, (data) => updateItem(data, id, { ...coffee, unitCents: 900 }));
  await sync(first);
  expect(monthItems(await sync(second), '2026-08')[0]!.unitCents).toBe(900);
});

test('exclusão e dispensa chegam no outro celular', async () => {
  const { first, second, id, coffee } = await pair();
  await change(first, (data) => dismissMissing(removeItem(data, id, coffee.id), '2026-08', 'leite'));
  await sync(first);
  const other = await sync(second);
  expect(monthItems(other, '2026-08')).toEqual([]);
  expect(other.dismissed?.['2026-08']).toEqual(['leite']);
});

test('mudanças dos dois lados se juntam e a troca de escritas para', async () => {
  const { first, second, id } = await pair();
  const bread = createItem({ name: 'Pão', quantityMilli: 1000, unit: 'un', unitCents: 100 }, 3);
  const milk = createItem({ name: 'Leite', quantityMilli: 1000, unit: 'un', unitCents: 200 }, 4);
  const [mine, theirs] = [createPurchase('2026-08', 5), createPurchase('2026-08', 6)];
  await change(first, (data) => addPurchase(addItems(data, id, [bread]), mine));
  await change(second, (data) => addPurchase(addItems(data, id, [milk]), theirs));
  for (let round = 0; round < 3; round += 1) {
    await sync(first);
    await sync(second);
  }
  const settled = mockCount.writes;
  const a = await sync(first);
  const b = await sync(second);
  expect(mockCount.writes).toBe(settled);
  const summary = (data: Data) =>
    purchasesOf(data, '2026-08').map((p) => [p.id, p.number, p.items.map((item) => item.name).sort()]);
  expect(summary(a)).toEqual(summary(b));
  expect(monthItems(a, '2026-08')).toHaveLength(3);
});

test('com o tempo real ligado, só lê o que vai gravar', async () => {
  const { first, id, coffee } = await pair();
  const stop = watchCloud(db, 'u1', () => undefined);
  mockCount.reads = 0;
  await sync(first);
  expect(mockCount.reads).toBe(0);
  await change(first, (data) => updateItem(data, id, { ...coffee, unitCents: 700 }));
  await sync(first);
  await sync(first);
  expect(mockCount.reads).toBe(1);
  stop();
});

test('conta apagada em outro celular não é reenviada', async () => {
  const { second } = await pair();
  mockServer.clear();
  startAccountCheck('u1')();
  await sync(second);
  expect(checkedRecently('u1')).toBe(false);
  await sync(second);
  expect(mockServer.size).toBe(0);
});

test('excluir só deste celular mantém a nuvem, não volta sozinho e pode ser trazido', async () => {
  const { first, second, id } = await pair();
  const before = mockServer.get('users/u1/months/2026-08');
  await change(first, (data) => hidePurchase(data, id));
  const writes = mockCount.writes;
  await sync(first);
  expect(purchasesOf(await sync(first), '2026-08')).toEqual([]);
  expect(mockCount.writes).toBe(writes);
  expect(mockServer.get('users/u1/months/2026-08')).toBe(before);

  const bread = createPurchase('2026-08', 7);
  await change(first, (data) => addPurchase(data, bread));
  await sync(first);
  expect(purchasesOf(await sync(second), '2026-08').map((p) => p.id)).toEqual([id, bread.id]);

  await change(first, showHidden);
  expect(purchasesOf(await sync(first), '2026-08').map((p) => p.id).sort()).toEqual([id, bread.id].sort());
});

test('desfazer devolve a mesma compra', async () => {
  const { first, id } = await pair();
  const [purchase] = purchasesOf(await sync(first), '2026-08');
  await change(first, (data) => hidePurchase(data, id));
  const data = await change(first, (current) => unhidePurchase(current, purchase!));
  expect(purchasesOf(data, '2026-08')).toEqual([purchase]);
  expect(data.hidden).toBeUndefined();
});

test('compra escondida aqui e excluída da nuvem em outro celular sai da nuvem', async () => {
  const { first, second, id } = await pair();
  await change(first, (data) => hidePurchase(data, id));
  await change(second, (data) => removePurchase(data, id));
  await sync(second);
  expect((await sync(first)).hidden).toEqual([]);
  expect(JSON.parse(mockServer.get('users/u1/months/2026-08')!).purchases).toEqual({});
});

test('avisa só quando envia ou recebe, nunca na conferência', async () => {
  const { first, second, id, coffee } = await pair();
  const onTransfer = jest.fn();
  const run = (phone: Phone) => on(phone, () => syncData(db, 'u1', onTransfer));
  const stop = watchCloud(db, 'u1', () => undefined);
  await run(first);
  onTransfer.mockClear();
  await run(first);
  await run(first);
  expect(onTransfer).not.toHaveBeenCalled();
  await change(first, (data) => updateItem(data, id, { ...coffee, unitCents: 800 }));
  await run(first);
  expect(onTransfer).toHaveBeenCalled();
  stop();
  onTransfer.mockClear();
  await run(second);
  expect(onTransfer).toHaveBeenCalled();
  onTransfer.mockClear();
  await run(second);
  expect(onTransfer).not.toHaveBeenCalled();
});

test('não há laço: depois de assentar, nada muda nem é gravado de novo', async () => {
  const { first, second, id, coffee } = await pair();
  await change(first, (data) => addEntry(dismissMissing(removeItem(data, id, coffee.id), '2026-08', 'leite'), 'Arroz'));
  await change(second, (data) => addPurchase(finishPurchase(setBudget(data, id, 5000), id), createPurchase('2026-08', 9)));
  const full = (phone: Phone) =>
    on(phone, async () => [await syncData(db, 'u1'), await syncList(db, 'u1')]);
  for (const phone of [first, second, first, second]) await full(phone);
  const writes = mockCount.writes;
  const results: boolean[] = [];
  for (const phone of [first, second, first, second]) {
    await on(phone, async () => results.push(await syncData(db, 'u1'), await syncList(db, 'u1')));
  }
  expect(results).not.toContain(true);
  expect(mockCount.writes).toBe(writes);
});

test('sem novidade, não regrava os dados nem a base no aparelho', async () => {
  const { first, second, id } = await pair();
  await change(second, (data) => addPurchase(finishPurchase(setBudget(data, id, 5000), id), createPurchase('2026-08', 9)));
  const full = (phone: Phone) => on(phone, async () => [await syncData(db, 'u1'), await syncList(db, 'u1')]);
  for (const phone of [second, first, second, first]) await full(phone);
  const setItem = jest.mocked(AsyncStorage.setItem);
  for (const phone of [first, second]) {
    await on(phone, async () => {
      setItem.mockClear();
      await syncData(db, 'u1');
      await syncList(db, 'u1');
      expect(setItem).not.toHaveBeenCalled();
    });
  }
});

test('respostas sobre nomes chegam ao outro aparelho e o desfazer também', async () => {
  const first: Phone = {};
  const second: Phone = {};
  const pairs = (phone: Phone) => on(phone, () => syncPairs(db, 'u1'));

  await change(first, (data) => answerPair(data, 'saco lixo', 'saco lixo forte', true, 1));
  await pairs(first);
  expect((await pairs(second)).pairs?.['saco lixo+saco lixo forte']).toMatchObject({ same: true });

  await change(second, (data) => forgetPair(data, 'saco lixo+saco lixo forte', 2));
  await pairs(second);
  expect((await pairs(first)).pairs?.['saco lixo+saco lixo forte']).toMatchObject({ deleted: true });
});
