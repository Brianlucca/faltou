import * as SystemUI from 'expo-system-ui';

/** A janela do aparelho na cor do app: sem clarão branco no tema escuro. */
export function paintSystemBackground(color: string): void {
  SystemUI.setBackgroundColorAsync(color).catch(() => undefined);
}
