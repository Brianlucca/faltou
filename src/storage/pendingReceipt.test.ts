import AsyncStorage from '@react-native-async-storage/async-storage';

import { clearPending, loadPending, PENDING_KEY, savePending } from './pendingReceipt';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const url = 'https://nfe.sefaz.ba.gov.br/qrcode?p=1';

beforeEach(() => AsyncStorage.clear());

test('guarda o link por compra e limpa só a pedida', async () => {
  await savePending('a', url);
  await savePending('b', url);
  await clearPending('a');
  expect(await loadPending('a')).toBeNull();
  expect(await loadPending('b')).toBe(url);
  await clearPending('b');
  expect(await AsyncStorage.getItem(PENDING_KEY)).toBeNull();
});

test('descarta link que não é de cupom e conteúdo quebrado', async () => {
  await savePending('a', 'https://exemplo.com/?p=1');
  expect(await loadPending('a')).toBeNull();
  await AsyncStorage.setItem(PENDING_KEY, '{quebrado');
  expect(await loadPending('a')).toBeNull();
});
