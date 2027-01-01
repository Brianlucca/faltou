import { cheaperNote } from './priceText';

const cheaper = { key: 'cafe', name: 'Café', unit: 'un', differenceCents: 160, market: 'Assaí' } as const;

test('aviso da compra atual compara sem prefixo', () => {
  expect(cheaperNote({ ...cheaper, here: true }).replace(/\s/g, ' ')).toBe('R$ 1,60 mais barato que no Assaí');
});

test('aviso de outro mercado diz onde estava mais barato', () => {
  expect(cheaperNote({ ...cheaper, here: false }).replace(/\s/g, ' ')).toBe('R$ 1,60 mais barato no Assaí');
});
