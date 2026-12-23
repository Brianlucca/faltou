import { shouldLock, startAbsence } from './lock';

test('só bloqueia depois de 1 min fora', () => {
  const away = startAbsence(1000, null);
  expect(shouldLock(away, 1000 + 59_999)).toBe(false);
  expect(shouldLock(away, 1000 + 60_000)).toBe(true);
});

test('saída aberta pelo próprio app tem mais tempo', () => {
  const away = startAbsence(10_000, 9000);
  expect(shouldLock(away, 10_000 + 2 * 60_000)).toBe(false);
  expect(shouldLock(away, 10_000 + 5 * 60_000)).toBe(true);
});

test('aviso antigo não vale para uma saída posterior', () => {
  expect(startAbsence(10_000, 1000).excused).toBe(false);
});
