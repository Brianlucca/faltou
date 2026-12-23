import type { Item, Purchase, Unit } from './types';

type Priced = Pick<Item, 'quantityMilli' | 'unit' | 'unitCents'>;

const SUBUNITS: Unit[] = ['g', 'mL'];

function priceDivisor(unit: Unit): number {
  return SUBUNITS.includes(unit) ? 1_000_000 : 1000;
}

/** Unidade a que o preço se refere. */
export function priceUnit(unit: Unit): Unit {
  if (unit === 'g') return 'kg';
  return unit === 'mL' ? 'L' : unit;
}

export function formatQuantity(quantityMilli: number, unit: Unit): string {
  const value = quantityMilli / 1000;
  const fixed = unit === 'kg' || unit === 'L' ? value.toFixed(3) : String(value);
  return fixed.replace('.', ',');
}

export function pricedQuantity(quantityMilli: number, unit: Unit): number {
  return quantityMilli / priceDivisor(unit);
}

export function lineCents({ quantityMilli, unit, unitCents }: Priced): number {
  return Math.round(((unitCents ?? 0) * quantityMilli) / priceDivisor(unit));
}

export function totalCents(items: Priced[]): number {
  return items.reduce((sum, item) => sum + lineCents(item), 0);
}

export function unpricedCount(items: Priced[]): number {
  return items.filter((item) => item.unitCents === null).length;
}

export function formatCents(cents: number): string {
  const absolute = Math.abs(cents);
  const reais = String(Math.floor(absolute / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const centavos = String(absolute % 100).padStart(2, '0');
  return `${cents < 0 ? '-' : ''}R$ ${reais},${centavos}`;
}

/** `null` sem orçamento; `leftCents` negativo = estourou. */
export function budgetStatus({ items, budget }: Pick<Purchase, 'items' | 'budget'>) {
  if (budget?.cents == null) return null;
  const total = totalCents(items);
  return { budgetCents: budget.cents, totalCents: total, leftCents: budget.cents - total };
}

/** `null` sem valor pago; `differenceCents` positivo = o caixa cobrou mais que o total do app. */
export function paidStatus({ items, paid }: Pick<Purchase, 'items' | 'paid'>) {
  if (paid?.cents == null) return null;
  const total = totalCents(items);
  return { paidCents: paid.cents, totalCents: total, differenceCents: paid.cents - total };
}
