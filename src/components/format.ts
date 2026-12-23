import { formatCents, formatQuantity } from '../domain/money';
import { monthKeyOf, monthName } from '../domain/month';
import type { Item, MonthKey, Purchase } from '../domain/types';

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function monthTitle(key: MonthKey): string {
  return capitalize(monthName(key));
}

export function shortMonth(key: MonthKey): string {
  return monthName(key).slice(0, 3);
}

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function shortDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

export function listNames(names: string[], limit = 4): string {
  const shown = names.slice(0, limit).join(', ');
  const rest = names.length - limit;
  return rest > 0 ? `${shown} e mais ${rest}` : shown;
}

export { formatQuantity, priceUnit } from '../domain/money';

export function describeLine({ quantityMilli, unit, unitCents }: Pick<Item, 'quantityMilli' | 'unit' | 'unitCents'>): string {
  const quantity = `${formatQuantity(quantityMilli, unit)} ${unit}`;
  return unitCents === null ? quantity : `${quantity} × ${formatCents(unitCents)}`;
}

/** Data em que a compra foi criada; em mês lançado depois, avisa que é a data do lançamento. */
export function purchaseDate({ month, createdAt }: Pick<Purchase, 'month' | 'createdAt'>): string {
  const created = new Date(createdAt);
  if (monthKeyOf(created) !== month) return `lançada em ${shortDate(createdAt)}`;
  return created.toDateString() === new Date().toDateString() ? 'hoje' : shortDate(createdAt);
}
