import type { Purchase } from '../domain/types';
import { leftoverText } from './amountText';

const purchase = (budget: number | null, paid: number | null = null) =>
  ({
    items: [{ id: 'a', name: 'Arroz', unit: 'un', quantityMilli: 1000, unitCents: 3000 }],
    ...(budget !== null && { budget: { cents: budget, at: 1 } }),
    ...(paid !== null && { paid: { cents: paid, at: 1 } }),
  }) as unknown as Purchase;

test('sem orçamento não mostra nada', () => {
  expect(leftoverText(purchase(null))).toBeNull();
});

test('diz quanto sobrou, passou ou se bateu', () => {
  expect(leftoverText(purchase(5000))).toContain('Sobrou');
  expect(leftoverText(purchase(2000))).toContain('Passou');
  expect(leftoverText(purchase(3000))).toContain('exatamente');
});

test('o valor pago no caixa vale mais que a soma do app', () => {
  expect(leftoverText(purchase(3000, 3500))).toContain('Passou');
});
