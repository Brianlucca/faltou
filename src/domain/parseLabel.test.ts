import { parseLabel } from './parseLabel';

const unit = (cents: number) => ({ kind: 'unit', cents, minQuantity: null });

it('lê nome com gramatura e preço', () => {
  expect(parseLabel(['BISC RECH CHOC 130G', 'R$ 3,49'])).toEqual({
    name: 'Bisc rech choc 130 g',
    unit: 'un',
    prices: [unit(349)],
  });
});

it('junta o nome quebrado em linhas e ignora código e validade', () => {
  const label = parseLabel(['BISCOITO RECHEADO', 'CHOCOLATE', '130G', '7891000100103', 'Validade 12/12/26', 'R$3.49']);
  expect(label.name).toBe('Biscoito recheado chocolate 130 g');
  expect(label.prices).toEqual([unit(349)]);
});

it.each([
  [['CAFE 500G', 'R$ 24', '90']],
  [['CAFE 500G', 'R$ 24', ',90']],
  [['CAFE 500G', '24', ',90']],
  [['CAFE 500G', 'R$ 24 90']],
])('junta centavos separados: %j', (lines) => {
  expect(parseLabel(lines).prices).toEqual([unit(2490)]);
});

it('usa o preço por kg em produto pesado', () => {
  expect(parseLabel(['BANANA PRATA', 'R$ 6,99/kg'])).toEqual({ name: 'Banana prata', unit: 'kg', prices: [unit(699)] });
  expect(parseLabel(['TOMATE ITALIANO KG', 'R$ 8,99'])).toEqual({ name: 'Tomate italiano', unit: 'kg', prices: [unit(899)] });
});

it('ignora o preço por kg de referência em produto embalado', () => {
  const label = parseLabel(['BISCOITO MAIZENA 400G', 'R$ 5,20', 'Preço por kg: R$ 13,00']);
  expect(label).toMatchObject({ unit: 'un', prices: [unit(520)] });
});

it('separa atacado, leve 3 e clube', () => {
  expect(parseLabel(['BISC RECH CHOC 130G', 'R$ 3,49', 'LEVE 3: 2,99 · CLUBE: 2,79']).prices).toEqual([
    unit(349),
    { kind: 'wholesale', cents: 299, minQuantity: 3 },
    { kind: 'club', cents: 279, minQuantity: null },
  ]);
});

it('lê quantidade mínima escrita antes ou depois do preço', () => {
  const wholesale = { kind: 'wholesale', cents: 449, minQuantity: 6 };
  expect(parseLabel(['LEITE INTEGRAL 1L', 'R$ 4,99', 'A PARTIR DE 6 UN', 'R$ 4,49']).prices).toEqual([unit(499), wholesale]);
  expect(parseLabel(['LEITE INTEGRAL 1L', 'R$ 4,99', 'R$ 4,49 a partir de 6 un']).prices).toEqual([unit(499), wholesale]);
});

it('divide o preço de "3 por"', () => {
  expect(parseLabel(['SABONETE 90G', '3 por R$ 9,00']).prices).toEqual([{ kind: 'wholesale', cents: 300, minQuantity: 3 }]);
});

it('fica com o preço novo em "de/por"', () => {
  expect(parseLabel(['ARROZ 5KG', 'De R$ 32,90', 'Por R$ 27,90']).prices).toEqual([unit(2790)]);
});

it('não confunde medida com preço', () => {
  expect(parseLabel(['REFRIGERANTE 1,50 L']).prices).toEqual([]);
});

it('devolve o que conseguiu ler', () => {
  expect(parseLabel(['R$ 3,49'])).toEqual({ name: null, unit: 'un', prices: [unit(349)] });
  expect(parseLabel([])).toEqual({ name: null, unit: 'un', prices: [] });
});
