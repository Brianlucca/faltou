import { itemKey } from './normalize';
import { findMissing } from './missing';
import { makeData, makeItem } from './testing';

const data = makeData({
    '2026-04': [makeItem('Sabão')],
    '2026-05': [makeItem('Café'), makeItem('Arroz 5kg')],
    '2026-06': [makeItem('Café'), makeItem('Arroz'), makeItem('Vinho')],
    '2026-07': [],
    '2026-08': [makeItem('Café', { unitCents: 900 }), makeItem('Leite')],
  '2026-09': [makeItem('arroz')],
});

test('último mês com itens e costume em 2 dos 3 últimos, menos o que já há', () => {
  const { items, monthsUsed } = findMissing(data, '2026-09');
  expect(monthsUsed).toEqual(['2026-08', '2026-06', '2026-05']);
  expect(items.map((item) => [item.name, item.frequency, item.unitCents])).toEqual([
    ['Café', 3, 900],
    ['Leite', 1, 100],
  ]);
});

test('o que veio só no mês anterior também falta', () => {
  const data = makeData({
    '2026-10': [makeItem('Mingau')],
    '2026-11': [makeItem('Feijão')],
    '2026-12': [makeItem('Leite')],
  });
  expect(findMissing(data, '2026-12').items.map((item) => item.name)).toEqual(['Feijão']);
});

test('com um só mês anterior mostra tudo dele', () => {
  expect(findMissing(data, '2026-05').items.map((item) => item.name)).toEqual(['Sabão']);
});

test('sem histórico não há faltas', () => {
  expect(findMissing(data, '2026-04')).toEqual({ items: [], monthsUsed: [] });
});

test('não mostra o que foi dispensado no mês', () => {
  const data = makeData({ '2026-07': [makeItem('Café'), makeItem('Leite')] }, { dismissed: { '2026-08': [itemKey('Café')] } });
  expect(findMissing(data, '2026-08').items.map((item) => item.name)).toEqual(['Leite']);
  expect(findMissing(data, '2026-09').items).toHaveLength(2);
});
