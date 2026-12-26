import { nudgeDue } from './usual';

test('avisa durante a compra só depois do quinto item e se faltar algo', () => {
  expect(nudgeDue(2, 5)).toBe(false);
  expect(nudgeDue(2, 6)).toBe(true);
  expect(nudgeDue(0, 20)).toBe(false);
});
