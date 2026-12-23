import { budgetStatus, formatCents, paidStatus } from '../domain/money';
import type { Purchase } from '../domain/types';

export function budgetText(purchase: Purchase): string {
  const status = budgetStatus(purchase);
  if (!status) return 'Definir orçamento';
  const { leftCents, budgetCents } = status;
  return leftCents < 0
    ? `Passou ${formatCents(-leftCents)} do orçamento de ${formatCents(budgetCents)}`
    : `Sobra ${formatCents(leftCents)} de ${formatCents(budgetCents)}`;
}

export function differenceText(differenceCents: number): string {
  if (!differenceCents) return 'igual ao total do app';
  return `${formatCents(Math.abs(differenceCents))} ${differenceCents > 0 ? 'a mais' : 'a menos'} que o app`;
}

export function paidText(purchase: Purchase): string {
  const status = paidStatus(purchase);
  if (!status) return 'Informar o valor pago no caixa';
  return `Pago ${formatCents(status.paidCents)}, ${differenceText(status.differenceCents)}`;
}
