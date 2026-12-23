import { readData } from './data';
import { isMonthKey } from './month';
import type { Data, MonthKey } from './types';

/** `items` e `finished` soltos são o formato antigo, de uma compra por mês. */
export type RemoteMonth = {
  purchases?: unknown;
  dismissed?: unknown;
  lastNumber?: unknown;
  items?: unknown;
  finished?: unknown;
};

export type Remote = {
  data: Data;
  months: MonthKey[];
  /** Partes com algo ilegível: não podem ser regravadas, senão o ilegível se perde. */
  unreadableMonths: Set<MonthKey>;
  unreadableRemoved: boolean;
};

function readMonth(month: MonthKey, { purchases, dismissed = [], lastNumber, items, finished }: RemoteMonth) {
  const extras = {
    dismissed: { [month]: dismissed },
    ...(lastNumber !== undefined && { lastNumber: { [month]: lastNumber } }),
  };
  if (purchases !== undefined) return readData({ version: 2, purchases, ...extras });
  const read = readData({
    version: 1,
    months: { [month]: items },
    ...(finished !== undefined && { finished: { [month]: finished } }),
    dismissed: extras.dismissed,
  });
  // O formato antigo deixava o documento vazio depois de excluir o mês.
  if (!read.data.purchases[month]?.items.length) {
    delete read.data.purchases[month];
    delete read.data.lastNumber?.[month];
  }
  return read;
}

export function readRemote(docs: (readonly [string, RemoteMonth])[], removed: unknown): Remote {
  const unreadableMonths = new Set<MonthKey>();
  const months: MonthKey[] = [];
  const user = readData({ version: 2, purchases: {}, removed });
  const data: Data = { ...user.data, dismissed: {}, lastNumber: {} };

  for (const [month, doc] of docs) {
    if (!isMonthKey(month)) continue;
    const read = readMonth(month, doc);
    const foreign = Object.values(read.data.purchases).some((purchase) => purchase!.month !== month);
    if (!read.lossless || foreign) unreadableMonths.add(month);
    months.push(month);
    Object.assign(data.purchases, read.data.purchases);
    Object.assign(data.dismissed!, read.data.dismissed);
    Object.assign(data.lastNumber!, read.data.lastNumber);
  }

  return { data, months, unreadableMonths, unreadableRemoved: !user.lossless };
}
