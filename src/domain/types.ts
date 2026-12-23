export const UNITS = ['un', 'kg', 'g', 'L', 'mL', 'pct', 'cx', 'dz'] as const;

export type Unit = (typeof UNITS)[number];

export type MonthKey = `${number}-${number}`;

export type Item = {
  id: string;
  name: string;
  quantityMilli: number;
  unit: Unit;
  /** Preço de 1 `unit`; em g e mL, o preço é por kg e por L. `null` = sem preço. */
  unitCents: number | null;
  createdAt: number;
};

export type ItemDraft = Omit<Item, 'id' | 'createdAt'>;

export type Closing = { at: number; done: boolean };

export type Purchase = {
  id: string;
  month: MonthKey;
  /** "Compra N" dentro do mês. */
  number: number;
  /** Ausente ou vazio: usa "Compra N". */
  name?: string;
  createdAt: number;
  items: Item[];
  /** Última finalização ou reabertura; na sincronização vence a mais recente. */
  finished?: Closing;
};

export type Data = {
  version: 2;
  purchases: Partial<Record<string, Purchase>>;
  /** Chaves (`itemKey`) marcadas como "Este mês não". */
  dismissed?: Partial<Record<MonthKey, string[]>>;
  /** Maior número já usado em cada mês, para excluir não reaproveitar. */
  lastNumber?: Partial<Record<MonthKey, number>>;
  /** Ids de itens e compras excluídos, para a sincronização não trazê-los de volta. */
  removed?: string[];
};
