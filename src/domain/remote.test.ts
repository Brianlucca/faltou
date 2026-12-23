import { readRemote } from './remote';
import { makeData, makeItem } from './testing';

test('lê o formato antigo como Compra 1 e marca só o mês com leitura com perda', () => {
  const remote = readRemote(
    [
      ['2026-06', { items: [] }],
      ['2026-07', { items: [makeItem('Sal')], finished: { at: 5, done: true } }],
      ['2026-08', { items: [makeItem('Café'), { name: 'ruim' }] }],
      ['2026-09', { items: [], finished: 'sim' }],
    ],
    undefined,
  );
  expect([...remote.unreadableMonths]).toEqual(['2026-08', '2026-09']);
  expect(remote.data.purchases['2026-06']).toBeUndefined();
  expect(remote.data.purchases['2026-07']).toMatchObject({ number: 1, finished: { at: 5, done: true } });
  expect(remote.data.purchases['2026-08']!.items).toEqual([makeItem('Café')]);
  expect(remote.unreadableRemoved).toBe(false);
});

test('lê o formato novo, com as compras do mês', () => {
  const { purchases } = makeData({ '2026-08': [makeItem('Café')] });
  const remote = readRemote([['2026-08', { purchases, lastNumber: 3 }]], []);
  expect(remote.data.purchases).toEqual(purchases);
  expect(remote.data.lastNumber).toEqual({ '2026-08': 3 });
  expect(remote.unreadableMonths.size).toBe(0);
});

test('lista de excluídos ilegível não é regravada', () => {
  expect(readRemote([], 'x').unreadableRemoved).toBe(true);
});
