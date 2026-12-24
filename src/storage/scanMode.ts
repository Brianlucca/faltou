import AsyncStorage from '@react-native-async-storage/async-storage';

export type ScanMode = 'label' | 'barcode';

export const SCAN_MODE_KEY = 'faltou:modo-camera';

export async function loadScanMode(fallback: ScanMode): Promise<ScanMode> {
  try {
    const saved = await AsyncStorage.getItem(SCAN_MODE_KEY);
    return saved === 'label' || saved === 'barcode' ? saved : fallback;
  } catch {
    return fallback;
  }
}

export async function saveScanMode(mode: ScanMode): Promise<void> {
  await AsyncStorage.setItem(SCAN_MODE_KEY, mode).catch(() => {});
}
