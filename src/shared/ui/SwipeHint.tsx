import { Pressable, Text, View } from 'react-native';

import { Icon } from './Icon';

type Props = { onDismiss: () => void; text?: string; label?: string };

export function SwipeHint({
  onDismiss,
  text = 'Arraste: → editar · ← apagar',
  label = 'Dica: arraste um item para a direita para editar, ou para a esquerda para apagar',
}: Props) {
  return (
    <View className="flex-row items-center justify-between gap-2">
      <Text
        accessibilityLabel={label}
        className="flex-1 text-caption text-muted">
        {text}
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
