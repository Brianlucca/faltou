import { compareItems } from './compare';
import { makeItem } from './testing';

test('totais, percentual e itens por lado', () => {
  const result = compareItems(
    [makeItem('Arroz', { unitCents: 1000 }), makeItem('Café')],
    [
      makeItem('arroz', { unitCents: 1200 }),
      makeItem('Arroz', { quantityMilli: 3000, unitCents: 1000 }),
      makeItem('Leite'),
    ],
  );

  expect(result.differenceCents).toBe(3200);
  expect(result.percent).toBeCloseTo((3200 / 1100) * 100);
  expect(result.onlyA.map((item) => item.name)).toEqual(['Café']);
  expect(result.onlyB.map((item) => item.name)).toEqual(['Leite']);
  expect(result.both[0].b).toMatchObject({ quantityMilli: 4000, averageCents: 1050 });
});

test('junta g com kg e não calcula percentual sobre zero', () => {
  const result = compareItems(
    [],
    [makeItem('Queijo', { unit: 'g', quantityMilli: 500_000, unitCents: 4000 })],
  );
  expect(result.percent).toBeNull();
  expect(result.onlyB[0]).toMatchObject({ unit: 'kg', quantityMilli: 500, averageCents: 4000 });
});
