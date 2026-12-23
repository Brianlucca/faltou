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

/** Valor opcional; `null` = apagado. Na sincronização vence o mais recente. */
export type Amount = { at: number; cents: number | null };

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
  budget?: Amount;
  /** Valor pago no caixa. */
  paid?: Amount;
};

export type ListEntry = {
  /** `itemKey(name)`: o mesmo nome é a mesma entrada em qualquer aparelho. */
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  done: boolean;
  deleted?: boolean;
  /** Id do item da compra que marcou a entrada. */
  doneBy?: string;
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
  /** Lista de compras, sincronizada à parte dos meses. */
  list?: Partial<Record<string, ListEntry>>;
};
