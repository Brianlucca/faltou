import { displayName } from './displayName';

it.each([
  ['LAVA LOUCA LIQ ESPUMIL 500ML M', 'Lava Louca Liq Espumil 500ml M'],
  ['ESPONJA POLiAL MULTIUSO UN', 'Esponja Polial Multiuso un'],
  ['SACO LIXO BRASILEIRINHO 100LT', 'Saco Lixo Brasileirinho 100lt'],
  ['POLPA DE SUCO 2,5L', 'Polpa de Suco 2,5L'],
  ['ARROZ 5KG', 'Arroz 5kg'],
])('shows %s as %s', (raw, shown) => {
  expect(displayName(raw)).toBe(shown);
});

it('leaves typed names alone', () => {
  expect(displayName('Refrig Coca Cola Pet 2,5l s Ac')).toBe('Refrig Coca Cola Pet 2,5l s Ac');
  expect(displayName('pão de Ló')).toBe('pão de Ló');
});
