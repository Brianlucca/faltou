import { purchaseName } from './data';
import { listEntries } from './list';
import { budgetStatus, formatCents, formatQuantity, lineCents, paidStatus, totalCents, unpricedCount } from './money';
import { monthLabel } from './month';
import type { Data, Item, Purchase } from './types';

export function listText(data: Data): string | null {
  const pending = listEntries(data).filter((entry) => !entry.done);
  if (!pending.length) return null;
  const count = `${pending.length} ${pending.length === 1 ? 'item' : 'itens'}`;
  return [`Lista de compras (${count})`, '', ...pending.map((entry) => `- ${entry.name}`)].join('\n');
}

function itemLine(item: Item): string {
  const quantity = `${formatQuantity(item.quantityMilli, item.unit)} ${item.unit}`;
  const price = item.unitCents === null ? 'sem preço' : formatCents(lineCents(item));
  return `- ${item.name} (${quantity}): ${price}`;
}

function totals(purchase: Purchase): string[] {
  const unpriced = unpricedCount(purchase.items);
  const budget = budgetStatus(purchase);
  const paid = paidStatus(purchase);
  return [
    `Total: ${formatCents(totalCents(purchase.items))}`,
    ...(unpriced ? [`Itens sem preço: ${unpriced}`] : []),
    ...(budget ? [`Orçamento: ${formatCents(budget.budgetCents)}`] : []),
    ...(paid ? [`Pago no caixa: ${formatCents(paid.paidCents)}`] : []),
  ];
}

export function purchaseText(purchase: Purchase): string {
  const title = `${purchaseName(purchase)} de ${monthLabel(purchase.month)}`;
  return [title, ...purchase.items.map(itemLine), '', ...totals(purchase)].join('\n');
}
