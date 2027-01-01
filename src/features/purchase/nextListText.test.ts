import { addedText } from './nextListText';

test('diz quantos entraram e quais já estavam', () => {
  expect(addedText(1, [])).toBe('1 item posto na Lista');
  expect(addedText(1, ['Banana'])).toBe('1 item posto na Lista · Banana já estava lá');
  expect(addedText(2, ['Banana', 'Leite'])).toBe('2 itens postos na Lista · Banana, Leite já estavam lá');
  expect(addedText(2, ['Banana', 'Leite', 'Sal', 'Pão'])).toBe('2 itens postos na Lista · Banana, Leite e mais 2 já estavam lá');
});
