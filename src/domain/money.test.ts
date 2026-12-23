import { formatCents, lineCents, totalCents, unpricedCount } from './money';

const item = (quantityMilli: number, unitCents: number | null, unit: 'un' | 'kg' | 'g' = 'un') => ({
  quantityMilli,
  unitCents,
  unit,
});

test('arredonda a linha e soma', () => {
  expect(lineCents(item(485, 799, 'kg'))).toBe(388);
  expect(totalCents([item(2000, 549), item(1000, null)])).toBe(1098);
  expect(unpricedCount([item(2000, 549), item(1000, null)])).toBe(1);
});

test('gramas usam o preço por kg', () => {
  expect(lineCents(item(500_000, 1000, 'g'))).toBe(500);
});

test('formata em reais', () => {
  expect(formatCents(123456)).toBe('R$ 1.234,56');
  expect(formatCents(-5)).toBe('-R$ 0,05');
});

test('meio centavo em peso arredonda para cima', () => {
  expect(lineCents({ quantityMilli: 1005, unit: 'kg', unitCents: 100 })).toBe(101);
});
