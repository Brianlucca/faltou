import AsyncStorage from '@react-native-async-storage/async-storage';

import { DAY_KEY, ID_KEY, sendPing } from './usage';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-constants', () => ({ expoConfig: { version: '1.0.0' } }));

const fetchMock = jest.fn();
const today = new Date(2026, 2, 1, 10);
const tomorrow = new Date(2026, 2, 2, 10);

const sentBody = (call: number) => JSON.parse(fetchMock.mock.calls[call][1].body);

beforeEach(async () => {
  await AsyncStorage.clear();
  fetchMock.mockReset().mockResolvedValue({ ok: true });
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example/';
  globalThis.fetch = fetchMock;
});

test('envia só id e versão, uma vez por dia, com o mesmo id', async () => {
  await sendPing(today);
  await sendPing(today);
  await sendPing(tomorrow);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(fetchMock.mock.calls[0][0]).toBe('https://api.example/v1/ping');
  expect(sentBody(0)).toEqual({ id: expect.stringMatching(/^[0-9a-f]{32}$/), version: '1.0.0' });
  expect(sentBody(1).id).toBe(sentBody(0).id);
});

test('sem internet ou com erro do servidor não lança e tenta depois', async () => {
  fetchMock.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ ok: false });
  await expect(sendPing(today)).resolves.toBeUndefined();
  await sendPing(today);
  expect(await AsyncStorage.getItem(DAY_KEY)).toBeNull();
  await sendPing(today);
  expect(fetchMock).toHaveBeenCalledTimes(3);
  expect(await AsyncStorage.getItem(DAY_KEY)).not.toBeNull();
});

test('chamadas simultâneas enviam um ping só', async () => {
  await Promise.all([sendPing(today), sendPing(today)]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('sem endereço da API não envia nem cria id', async () => {
  delete process.env.EXPO_PUBLIC_API_URL;
  await sendPing(today);
  expect(fetchMock).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem(ID_KEY)).toBeNull();
});
