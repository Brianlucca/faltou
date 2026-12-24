import { syncText } from './syncText';

const status = { syncing: false, lastSuccessAt: null, error: null, deletionPending: false };

test('keeps the error visible while retrying', () => {
  expect(syncText({ ...status, syncing: true, error: 'Falhou' })).toBe('Falhou');
});

test('shows the copy in progress when there is no error', () => {
  expect(syncText({ ...status, syncing: true })).toBe('Copiando para a nuvem…');
});
