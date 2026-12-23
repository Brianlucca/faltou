import * as SystemUI from 'expo-system-ui';

export function paintSystemBackground(color: string): void {
  SystemUI.setBackgroundColorAsync(color).catch(() => undefined);
}
