import { isItemDraft } from './data';
import { lineCents } from './money';
import { toMonthKey } from './month';
import type { ItemDraft, MonthKey, Unit } from './types';

export type ReceiptItem = ItemDraft & {
  unitCents: number;
  totalCents: number;
  doubtful: boolean;
};

export type Receipt = {
  items: ReceiptItem[];
  totalCents: number | null;
  month: MonthKey | null;
};

type Fields = Record<'name' | 'quantity' | 'unit' | 'price' | 'total', string>;

const NUMBER = String.raw`\d+(?:[.,]\d+)*`;
const MONEY = String.raw`(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2,4}`;
// Com os rótulos "Vl. Unit." e "Vl. Total", o portal pode omitir os centavos ("67").
const LABELLED_MONEY = String.raw`(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,4})?`;
const TABLE_UNITS = 'UNID|UND|UN|KG|GR|G|ML|LT|L|PCT|PC|CX|DZ';

const LABELLED = new RegExp(
  String.raw`([^\n]+?)\s*\(\s*C[óo]d(?:igo|\.)?\s*:?\s*[\w.-]*\s*\)\s*` +
    String.raw`Qtd[e]?\.?\s*:?\s*(${NUMBER})\s*` +
    String.raw`UN\s*:\s*([A-Za-z]*)\.?\d*\s*` +
    String.raw`Vl\.?\s*Unit\.?\s*:?\s*(?:R\$\s*)?(${LABELLED_MONEY})\s*` +
    String.raw`Vl\.?\s*Total\s*:?\s*(?:R\$\s*)?(${LABELLED_MONEY})`,
  'gi',
);

const TABLE_ROW = new RegExp(
  String.raw`^\s*(?:(?:\d{1,3}\s+)?\d{4,14}\s+|0\d{2}\s+)?(.*?[A-Za-zÀ-ú].*?)\s+` +
    String.raw`(${NUMBER})\s*(${TABLE_UNITS})\s+(?:[xX]\s*)?` +
    String.raw`(?:R\$\s*)?(${MONEY})\s+(?:R\$\s*)?(${MONEY})\s*$`,
  'gim',
);

const UNIT_ALIASES: Record<string, Unit> = {
  un: 'un', und: 'un', unid: 'un', pc: 'un', kg: 'kg', g: 'g', gr: 'g',
  l: 'L', lt: 'L', ml: 'mL', pct: 'pct', cx: 'cx', dz: 'dz',
};

function toNumber(text: string): number {
  return Number(text.includes(',') ? text.replace(/\./g, '').replace(',', '.') : text);
}

// Em dinheiro o ponto é sempre milhar: "1.000" são mil reais.
function toReais(text: string): number {
  return Number(text.replace(/\./g, '').replace(',', '.'));
}

function toCents(text: string): number {
  return Math.round(toReais(text) * 100);
}

function toItem(fields: Fields): ReceiptItem | null {
  const quantityMilli = Math.round(toNumber(fields.quantity) * 1000);
  const knownUnit = UNIT_ALIASES[fields.unit.toLowerCase()];
  const unit = knownUnit ?? 'un';
  const printedCents = toCents(fields.price);
  // O cupom cota g e mL pela própria unidade; o app guarda o preço por kg e por L.
  const unitCents = unit === 'g' || unit === 'mL' ? Math.round(toReais(fields.price) * 100_000) : printedCents;
  const total = toCents(fields.total);
  const computed = lineCents({ quantityMilli, unit, unitCents });

  const item = {
    name: fields.name.replace(/\s+/g, ' ').trim(),
    quantityMilli,
    unit,
    unitCents,
    totalCents: total,
    doubtful: !knownUnit || Math.abs(computed - total) > 1,
  };
  return isItemDraft(item) ? item : null;
}

function matchItems(text: string, pattern: RegExp): ReceiptItem[] {
  // Grupos numerados de propósito: no Hermes, grupos nomeados chegam sem `groups` e o app fecha.
  return [...text.matchAll(pattern)]
    .map(([, name, quantity, unit, price, total]) => toItem({ name, quantity, unit, price, total }))
    .filter((item): item is ReceiptItem => item !== null);
}

function findTotal(text: string): number | null {
  for (const label of ['Valor\\s+total', 'Valor\\s+a\\s+pagar']) {
    const pattern = new RegExp(`${label}\\s*(?:R\\$)?\\s*:?\\s*(?:R\\$)?\\s*(${MONEY})`, 'i');
    const match = pattern.exec(text);
    if (match) return toCents(match[1]);
  }
  return null;
}

function findMonth(text: string): MonthKey | null {
  const match = /Emiss[ãa]o\s*:?\s*\d{2}\/(0[1-9]|1[0-2])\/(\d{4})/i.exec(text);
  return match ? toMonthKey(Number(match[2]), Number(match[1])) : null;
}

export function parseReceipt(text: string): Receipt {
  const clean = text.replace(/\u00a0/g, ' ').replace(/\r\n?/g, '\n');
  const labelled = matchItems(clean, LABELLED);

  return {
    items: labelled.length ? labelled : matchItems(clean, TABLE_ROW),
    totalCents: findTotal(clean),
    month: findMonth(clean),
  };
}
