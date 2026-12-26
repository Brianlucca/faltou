import { formatCents } from '@/domain/money';
import { monthName } from '@/domain/month';
import type { Cheaper, PriceVariation } from '@/domain/prices';
import type { MonthKey, Unit } from '@/domain/types';
import { displayName } from '@/shared/lib/displayName';

const UNIT_NAMES: Partial<Record<Unit, string>> = { un: 'unidade', pct: 'pacote', cx: 'caixa', dz: 'dúzia', kg: 'quilo', L: 'litro' };

export function unitName(unit: Unit): string {
  return UNIT_NAMES[unit] ?? unit;
}

export function trendOf({ differenceCents }: Pick<PriceVariation, 'differenceCents'>): 'up' | 'down' | 'same' {
  if (!differenceCents) return 'same';
  return differenceCents > 0 ? 'up' : 'down';
}

export const TRENDS = {
  up: { icon: 'trending-up', tone: 'missing', text: 'text-missing', verb: 'Subiu' },
  down: { icon: 'trending-down', tone: 'ok', text: 'text-ok', verb: 'Baixou' },
  same: { icon: 'minus', tone: 'muted', text: 'text-muted', verb: 'Mesmo preço' },
} as const;

export function monthText(month: MonthKey, now = new Date()): string {
  const year = month.slice(0, 4) === String(now.getFullYear()) ? '' : `/${month.slice(2, 4)}`;
  return `${monthName(month)}${year}`;
}

export function summaryText(variation: PriceVariation | null, lastMonth: MonthKey, now = new Date()): string {
  if (!variation) return `Só um preço, de ${monthText(lastMonth, now)}`;
  const { differenceCents, since } = variation;
  const trend = trendOf(variation);
  if (trend === 'same') return `${TRENDS.same.verb} de ${monthText(since, now)}`;
  return `${TRENDS[trend].verb} ${formatCents(Math.abs(differenceCents))} desde ${monthText(since, now)}`;
}

const FEMININE = /^(feira|padaria|quitanda|mercearia|loja|distribuidora)\b/i;

function placeText(market?: string): string {
  if (!market) return 'em outra compra';
  return `${FEMININE.test(market) ? 'na' : 'no'} ${market}`;
}

export function cheaperNote({ unit, differenceCents, market, here }: Cheaper): string {
  const per = unit === 'kg' || unit === 'L' ? `/${unit}` : '';
  const amount = `${formatCents(differenceCents)}${per} mais barato`;
  return here ? `Aqui: ${amount} que ${placeText(market)}` : `${amount} ${placeText(market)}`;
}

export function cheaperText(cheaper: Cheaper): string {
  return `${displayName(cheaper.name)}: ${cheaperNote(cheaper)}`;
}

export function historyText(variation: PriceVariation | null): string {
  if (!variation) return 'primeiro preço';
  const trend = trendOf(variation);
  if (trend === 'same') return 'igual';
  return `${TRENDS[trend].verb.toLowerCase()} ${formatCents(Math.abs(variation.differenceCents))}`;
}
