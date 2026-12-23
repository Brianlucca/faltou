import { parseReceipt } from './parseReceipt';

const portal = `SUPERMERCADO EXEMPLO
CNPJ: 00.000.000/0001-00
ARROZ T1 5KG (Código: 789100 )
Qtde.:2\tUN: UN\tVl. Unit.:\u00a0 5,49\tVl. Total
10,98
BANANA PRATA (Código: 42) Qtde.: 0,485 UN: KG Vl. Unit.: 7,99 Vl. Total 3,88
Qtd. total de itens: 2
Valor total R$: 14,86
Desconto R$: 1,00
Valor a pagar R$: 13,86
Emissão: 05/08/2026 18:32:10`;

test('layout com rótulos, em várias linhas ou em uma', () => {
  const receipt = parseReceipt(portal);
  expect(receipt.items).toEqual([
    { name: 'ARROZ T1 5KG', quantityMilli: 2000, unit: 'un', unitCents: 549, totalCents: 1098, doubtful: false },
    { name: 'BANANA PRATA', quantityMilli: 485, unit: 'kg', unitCents: 799, totalCents: 388, doubtful: false },
  ]);
  expect(receipt.totalCents).toBe(1486);
  expect(receipt.month).toBe('2026-08');
});

test('linhas em tabela, com ou sem número e código', () => {
  const receipt = parseReceipt(`Item Código Descrição Qtde UN Vl Unit Vl Total
001 7891000100 LEITE INTEGRAL 1L 6 UN x 4,99 29,94
3 CORACOES CAFE 500G\t1\tPCT\t18,90\t18,90
TV 50 POL 1 UN 1.999,00 1.999,00
Valor a pagar R$ 2.047,84`);

  expect(receipt.items.map((item) => [item.name, item.unit, item.totalCents])).toEqual([
    ['LEITE INTEGRAL 1L', 'un', 2994],
    ['3 CORACOES CAFE 500G', 'pct', 1890],
    ['TV 50 POL', 'un', 199900],
  ]);
  expect(receipt.totalCents).toBe(204784);
});

test('marca linha duvidosa', () => {
  const receipt = parseReceipt('SAL 1 FD 2,00 2,00\nSAL (Código: 1) Qtde.: 2 UN: FD Vl. Unit.: 2,00 Vl. Total 3,00');
  expect(receipt.items).toHaveLength(1);
  expect(receipt.items[0].doubtful).toBe(true);
});

test('texto sem itens', () => {
  expect(parseReceipt('Resolva a verificação')).toEqual({ items: [], totalCents: null, month: null });
});

test('descarta só o item inválido', () => {
  const receipt = parseReceipt(`\u00a0 (Código: 1) Qtde.: 1 UN: UN Vl. Unit.: 2,00 Vl. Total 2,00
SAL (Código: 2) Qtde.: 0 UN: UN Vl. Unit.: 2,00 Vl. Total 0,00
CAFE (Código: 3) Qtde.: 1 UN: UN Vl. Unit.: 9,00 Vl. Total 9,00`);
  expect(receipt.items.map((item) => item.name)).toEqual(['CAFE']);
});

test('preço sem centavos, como o portal da Bahia mostra', () => {
  const receipt = parseReceipt(`OLEO SINTETICO 5W-30 1L (Código:
7829
)
Qtde.:1\tUN: UN\tVl. Unit.:\u00a0 67\tVl. Total
67,00
ADITIVO (Código: 9) Qtde.:2 UN: UN Vl. Unit.: 1.000 Vl. Total 2.000,00
Qtd. total de itens:\t2
Valor a pagar R$:\t2.067,00`);

  expect(receipt.items).toEqual([
    { name: 'OLEO SINTETICO 5W-30 1L', quantityMilli: 1000, unit: 'un', unitCents: 6700, totalCents: 6700, doubtful: false },
    { name: 'ADITIVO', quantityMilli: 2000, unit: 'un', unitCents: 100000, totalCents: 200000, doubtful: false },
  ]);
  expect(receipt.totalCents).toBe(206700);
});
