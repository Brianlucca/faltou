import AsyncStorage from '@react-native-async-storage/async-storage';

import { lookupBarcode, rememberBarcode } from './barcode';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockIdToken = jest.fn();

jest.mock('./cloud', () => ({ getCloud: () => ({ idToken: mockIdToken }) }));

const fetchMock = jest.fn();

beforeEach(async () => {
  await AsyncStorage.clear();
  fetchMock.mockReset();
  mockIdToken.mockReset();
  delete process.env.EXPO_PUBLIC_API_URL;
  globalThis.fetch = fetchMock;
});

function answer(body: unknown, ok = true) {
  fetchMock.mockResolvedValue({ ok, json: async () => body });
}

test('usa a memória do aparelho antes da internet', async () => {
  await rememberBarcode('7891000100103', ' Leite ');
  await expect(lookupBarcode('7891000100103')).resolves.toEqual({ name: 'Leite' });
  expect(fetchMock).not.toHaveBeenCalled();
});

test('consulta a base pública só com o código', async () => {
  answer({ product: { product_name: 'Milk', product_name_pt: 'Leite' } });
  await expect(lookupBarcode('7891000100103')).resolves.toEqual({ name: 'Leite' });
  expect(fetchMock.mock.calls[0][0]).toContain('/7891000100103.json');
});

test('devolve null para desconhecido, falha de rede ou código inválido', async () => {
  answer({}, false);
  await expect(lookupBarcode('7891000100103')).resolves.toBeNull();
  fetchMock.mockRejectedValue(new Error('sem rede'));
  await expect(lookupBarcode('7891000100103')).resolves.toBeNull();
  await expect(lookupBarcode('http://x')).resolves.toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('com API configurada, envia o ID token', async () => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example/';
  mockIdToken.mockResolvedValue('t');
  answer({ name: 'Leite' });
  await expect(lookupBarcode('7891000100103')).resolves.toEqual({ name: 'Leite' });
  expect(fetchMock.mock.calls[0][0]).toBe('https://api.example/v1/barcode/7891000100103');
  expect(fetchMock.mock.calls[0][1].headers).toEqual({ Authorization: 'Bearer t' });
});

test('API fora do ar cai na base pública', async () => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example';
  mockIdToken.mockResolvedValue('t');
  fetchMock.mockRejectedValueOnce(new Error('dormindo'));
  answer({ product: { product_name: 'Leite' } });
  await expect(lookupBarcode('7891000100103')).resolves.toEqual({ name: 'Leite' });
  expect(fetchMock.mock.calls[1][0]).toContain('openfoodfacts');
});
