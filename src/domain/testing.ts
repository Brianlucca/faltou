import { emptyData, readData } from './data';
import type { Data, Item, MonthKey } from './types';

export function makeItem(name: string, overrides: Partial<Item> = {}): Item {
  return {
    id: name,
    name,
    quantityMilli: 1000,
    unit: 'un',
    unitCents: 100,
    createdAt: 1,
    ...overrides,
  };
}

export function makeData(months: Partial<Record<MonthKey, Item[]>>, overrides: Partial<Data> = {}): Data {
  const { purchases } = readData({ version: 1, months }).data;
  return { ...emptyData(), purchases, ...overrides };
}
