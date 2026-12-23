import { addItems, addPurchase, createPurchase, emptyData, monthItems, removeItem, removePurchase, restoreItem, restorePurchase } from './data';
import { mergeData } from './merge';
import { readRemote } from './remote';
import { makeItem } from './testing';
import type { Data } from './types';

const MONTH = '2026-08';

/** O que `push` grava e a próxima sincronização lê. */
function uploaded(data: Data): Data {
  const purchases = JSON.parse(JSON.stringify(data.purchases));
  return readRemote([[MONTH, { purchases }]], data.removed ?? []).data;
}

/** Um aparelho sincroniza com a nuvem e devolve os dois lados. */
function sync(device: Data, cloud: Data): [Data, Data] {
  const merged = mergeData(device, cloud);
  return [merged, uploaded(merged)];
}

function shopping() {
  const purchase = createPurchase(MONTH, 1);
  const data = addItems(addPurchase(emptyData(), purchase), purchase.id, [makeItem('Café'), makeItem('Leite')]);
  return { data, id: purchase.id };
}

const names = (data: Data) => monthItems(data, MONTH).map((item) => item.name);

test.each([
  ['compra', (data: Data, id: string) => removePurchase(data, id), []],
  ['item', (data: Data, id: string) => removeItem(data, id, 'Café'), ['Leite']],
])('apaguei %s, sincronizou e não volta, mesmo com cópia antiga em outro aparelho', (_, remove, left) => {
  const { data, id } = shopping();
  let [phone, cloud] = sync(data, emptyData());
  let [other] = sync(emptyData(), cloud);

  [phone, cloud] = sync(remove(phone, id), cloud);
  [other, cloud] = sync(other, cloud);
  // Aparelho reinstalado: só tem o que vem da nuvem.
  const [fresh] = sync(emptyData(), cloud);
  [phone] = sync(phone, cloud);

  for (const device of [phone, other, fresh]) expect(names(device)).toEqual(left);
});

test('desfazer depois de sincronizado mantém o item', () => {
  const { data, id } = shopping();
  let [phone, cloud] = sync(data, emptyData());
  [phone, cloud] = sync(removeItem(phone, id, 'Café'), cloud);
  [phone, cloud] = sync(restoreItem(phone, id, makeItem('Café'), 0), cloud);
  expect(names(sync(emptyData(), cloud)[0])).toEqual(['Café', 'Leite']);
  expect(names(phone)).toEqual(['Café', 'Leite']);
});

test('desfazer a exclusão da compra devolve o mesmo conteúdo e número', () => {
  const { data, id } = shopping();
  let [phone, cloud] = sync(data, emptyData());
  const deleted = phone.purchases[id]!;
  [phone, cloud] = sync(removePurchase(phone, id), cloud);
  [phone, cloud] = sync(restorePurchase(phone, deleted), cloud);
  expect(names(phone)).toEqual(['Café', 'Leite']);
  expect(Object.values(sync(emptyData(), cloud)[0].purchases).map((purchase) => purchase!.number)).toEqual([1]);
});

test('item novo de outro aparelho em compra apagada não se perde', () => {
  const { data, id } = shopping();
  let [phone, cloud] = sync(data, emptyData());
  const other = addItems(sync(emptyData(), cloud)[0], id, [makeItem('Sal')]);
  [phone, cloud] = sync(removePurchase(phone, id), cloud);
  expect(names(sync(other, cloud)[0])).toEqual(['Sal']);
});
