export const UNITS = ['un', 'kg', 'g', 'L', 'mL', 'pct', 'cx', 'dz'] as const;

export type Unit = (typeof UNITS)[number];

export type MonthKey = `${number}-${number}`;

export type Item = {
  id: string;
  name: string;
  quantityMilli: number;
  unit: Unit;
  unitCents: number | null;
  createdAt: number;
};

export type ItemDraft = Omit<Item, 'id' | 'createdAt'>;

export type Closing = { at: number; done: boolean };

export type Amount = { at: number; cents: number | null };

export type Purchase = {
  id: string;
  month: MonthKey;
  number: number;
  name?: string;
  createdAt: number;
  items: Item[];
  finished?: Closing;
  budget?: Amount;
  paid?: Amount;
};

export type ListEntry = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  done: boolean;
  deleted?: boolean;
  doneBy?: string;
};

export type Pair = { id: string; a: string; b: string; same: boolean; updatedAt: number; deleted?: boolean };

export type Data = {
  version: 2;
  purchases: Partial<Record<string, Purchase>>;
  dismissed?: Partial<Record<MonthKey, string[]>>;
  hidden?: string[];
  lastNumber?: Partial<Record<MonthKey, number>>;
  removed?: string[];
  list?: Partial<Record<string, ListEntry>>;
  pairs?: Partial<Record<string, Pair>>;
};
