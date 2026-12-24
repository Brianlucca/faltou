import AsyncStorage from '@react-native-async-storage/async-storage';

import { loadScanMode, saveScanMode, SCAN_MODE_KEY } from './scanMode';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(() => AsyncStorage.clear());

test('quem nunca usou a câmera fica com o modo padrão', async () => {
  expect(await loadScanMode('label')).toBe('label');
  expect(await loadScanMode('barcode')).toBe('barcode');
});

test('lembra o último modo usado', async () => {
  await saveScanMode('barcode');
  expect(await loadScanMode('label')).toBe('barcode');
  await saveScanMode('label');
  expect(await loadScanMode('barcode')).toBe('label');
});

test('ignora valor inválido guardado', async () => {
  await AsyncStorage.setItem(SCAN_MODE_KEY, 'qr');
  expect(await loadScanMode('label')).toBe('label');
});
