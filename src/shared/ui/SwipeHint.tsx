import { Pressable, Text, View } from 'react-native';

import { Icon } from './Icon';

export function SwipeHint({ onDismiss }: { onDismiss: () => void }) {
  return (
    <View className="flex-row items-center justify-between gap-2">
      <Text
        accessibilityLabel="Dica: arraste um item para a direita para editar, ou para a esquerda para apagar"
        className="flex-1 text-caption text-muted">
        Arraste: → editar · ← apagar
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dispensar dica"
        onPress={onDismiss}
        className="h-touch w-touch items-center justify-center rounded-control active:opacity-70">
        <Icon name="x" tone="muted" size={18} />
      </Pressable>
    </View>
  );
}
