import type { ProductPrices } from '@/domain/prices';

import { filterProducts } from './filterProducts';

const product = (name: string, ...cents: number[]): ProductPrices => ({
  key: name,
  name,
  unit: 'un',
  variant: 'un',
  names: [{ key: name, name }],
  joined: [],
  points: cents.map((unitCents, index) => ({ month: `2026-${10 + index}`, unitCents })),
});

const products = [product('Açúcar', 500, 600), product('Café', 900, 800), product('Sal', 200)];
const names = (list: ProductPrices[]) => list.map(({ name }) => name);

describe('filterProducts', () => {
  it('searches without accents or case', () => {
    expect(names(filterProducts(products, ' ACUCAR ', 'all'))).toEqual(['Açúcar']);
  });

  it('finds every size of a product and narrows by size', () => {
    const sizes = [product('Arroz 1kg', 700), product('Arroz 5 kg', 3000)];

    expect(names(filterProducts(sizes, 'arroz', 'all'))).toEqual(['Arroz 1kg', 'Arroz 5 kg']);
    expect(names(filterProducts(sizes, '5 kg', 'all'))).toEqual(['Arroz 5 kg']);
  });

  it('filters by the last variation', () => {
    expect(names(filterProducts(products, '', 'up'))).toEqual(['Açúcar']);
    expect(names(filterProducts(products, '', 'down'))).toEqual(['Café']);
  });
});
