import { makeData, makeItem } from './testing';
import { nudgeAt } from './usual';

const items = (count: number) => Array.from({ length: count }, (_, index) => makeItem(`item ${index}`));

test('avisa antes do fim em compras pequenas e no máximo aos 15 itens', () => {
  expect(nudgeAt(makeData({ '2026-07': items(10) }), '2026-08')).toBe(7);
  expect(nudgeAt(makeData({ '2026-07': items(60) }), '2026-08')).toBe(15);
  expect(nudgeAt(makeData({ '2026-07': items(1) }), '2026-08')).toBe(3);
  expect(nudgeAt(makeData({}), '2026-08')).toBe(15);
});
