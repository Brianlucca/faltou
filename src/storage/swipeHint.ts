import AsyncStorage from '@react-native-async-storage/async-storage';

export type SwipeHintState = { dismissed: boolean; peeks: number };

const KEY = 'faltou:swipeHint';

export async function loadSwipeHint(): Promise<SwipeHintState> {
  const saved = await AsyncStorage.getItem(KEY);
  return { dismissed: false, peeks: 0, ...(saved ? JSON.parse(saved) : null) };
}

export async function saveSwipeHint(state: SwipeHintState): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}
