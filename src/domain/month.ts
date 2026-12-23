import type { MonthKey } from './types';

const NAMES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

export function toMonthKey(year: number, month: number): MonthKey {
  return `${year}-${String(month).padStart(2, '0')}` as MonthKey;
}

export function monthKeyOf(date: Date): MonthKey {
  return toMonthKey(date.getFullYear(), date.getMonth() + 1);
}

export function isMonthKey(value: unknown): value is MonthKey {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function previousMonth(key: MonthKey): MonthKey {
  const [year, month] = key.split('-').map(Number);
  return month === 1 ? toMonthKey(year - 1, 12) : toMonthKey(year, month - 1);
}

export function monthsBefore(key: MonthKey, count: number): MonthKey[] {
  const months: MonthKey[] = [];
  for (let month = key; months.length < count; ) months.push((month = previousMonth(month)));
  return months;
}

export function monthName(key: MonthKey): string {
  return NAMES[Number(key.slice(5)) - 1];
}

export function monthLabel(key: MonthKey): string {
  return `${monthName(key)} de ${key.slice(0, 4)}`;
}
