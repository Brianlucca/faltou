import { isMonthKey, monthKeyOf, monthLabel, monthsBefore, previousMonth } from './month';

test('mês pela hora local', () => {
  expect(monthKeyOf(new Date(2026, 7, 31, 23, 59))).toBe('2026-08');
});

test('mês anterior vira o ano', () => {
  expect(previousMonth('2026-01')).toBe('2025-12');
  expect(previousMonth('2026-09')).toBe('2026-08');
});

test('meses passados, do mais recente ao mais antigo', () => {
  expect(monthsBefore('2026-02', 3)).toEqual(['2026-01', '2025-12', '2025-11']);
});

test('rótulo e validação', () => {
  expect(monthLabel('2026-08')).toBe('agosto de 2026');
  expect(isMonthKey('2026-13')).toBe(false);
});
