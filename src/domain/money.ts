import type { Item, Unit } from './types';

type Priced = Pick<Item, 'quantityMilli' | 'unit' | 'unitCents'>;

const SUBUNITS: Unit[] = ['g', 'mL'];

function priceDivisor(unit: Unit): number {
  return SUBUNITS.includes(unit) ? 1_000_000 : 1000;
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
