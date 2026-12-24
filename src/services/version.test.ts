import { currentUpdate, RECHECK_MS, refreshUpdate } from './version';

jest.mock('expo-constants', () => ({ expoConfig: { version: '1.0.0' } }));
jest.mock('expo-file-system', () => ({ Directory: class {}, File: class {}, Paths: {} }));
jest.mock('expo-intent-launcher', () => ({}));
jest.mock('./appLock', () => ({ excuseNextLeave: jest.fn() }));

const release = (latest: string) => ({
  latest,
  url: 'https://github.com/Brianlucca/faltou/releases/download/v/faltou.apk',
});

test('consulta de novo só depois do intervalo e não perde o aviso sem internet', async () => {
  let answer: unknown = release('1.0.0');
  const fetchMock = jest.fn(async () => {
    if (!answer) throw new Error('offline');
    return { ok: true, json: async () => answer };
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  process.env.EXPO_PUBLIC_API_URL = 'http://localhost';

  await refreshUpdate(0);
  expect(currentUpdate()).toBeNull();

  answer = release('1.1.0');
  await refreshUpdate(RECHECK_MS - 1);
  expect(fetchMock).toHaveBeenCalledTimes(1);

  await Promise.all([refreshUpdate(RECHECK_MS), refreshUpdate(RECHECK_MS)]);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(currentUpdate()?.version).toBe('1.1.0');

  answer = undefined;
  await refreshUpdate(RECHECK_MS * 2);
  expect(currentUpdate()?.version).toBe('1.1.0');
});
