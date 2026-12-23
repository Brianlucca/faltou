import { itemKey } from './normalize';

test('ignora acentos, caixa, medidas, pontuação e plural', () => {
  expect(itemKey('Feijões 1kg')).toBe(itemKey('FEIJOE, 500 g'));
  expect(itemKey('Leite  integral 1,5L')).toBe('leite integral');
  expect(itemKey('Ovos cx')).toBe('ovo cx');
});

test('mantém a medida se o nome for só ela', () => {
  expect(itemKey('5kg')).toBe('5kg');
});

test('nome só com emoji não gera chave vazia', () => {
  expect(itemKey('🍞')).toBe('🍞');
  expect(itemKey('🍞')).not.toBe(itemKey('🥛'));
});
