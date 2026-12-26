import AsyncStorage from '@react-native-async-storage/async-storage';

export type SwipeHintState = { dismissed: boolean; peeks: number };

export const SWIPE_HINT_KEY = 'faltou:swipeHint';
export const MISSING_SWIPE_HINT_KEY = 'faltou:swipeHint:faltou';

export async function loadSwipeHint(key: string): Promise<SwipeHintState> {
  const saved = await AsyncStorage.getItem(key);
  return { dismissed: false, peeks: 0, ...(saved ? JSON.parse(saved) : null) };
}

export async function saveSwipeHint(key: string, state: SwipeHintState): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(state));
}
