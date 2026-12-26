import { Pressable, Text, View } from 'react-native';

import { plural } from '@/shared/lib/format';
import { Icon } from '@/shared/ui/Icon';

import { similarText } from './similarText';

type Props = { count: number; similar: number; finished?: boolean; onPress: () => void; onDismiss?: () => void };

export function MissingBanner({ count, similar, finished, onPress, onDismiss }: Props) {
  if (!count) return null;
  const one = count === 1;
  const rest = finished ? (one ? ' ficou de fora' : ' ficaram de fora') : one ? ' ainda não entrou' : ' ainda não entraram';

  return (
    <View className="mb-2 flex-row items-center rounded-control border-2 border-dashed border-missing bg-missing-soft">
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Ver o que falta"
        onPress={onPress}
        className="min-h-touch flex-1 flex-row items-center gap-2 px-3 py-2 active:opacity-70">
        <View className="flex-1">
          <Text maxFontSizeMultiplier={1.4} className="text-caption text-ink">
            <Text className="font-bold text-missing">{plural(count, 'coisa do costume', 'coisas do costume')}</Text>
            {rest}
          </Text>
          {similar > 0 && <Text className="text-caption font-bold text-primary">{similarText(similar)}</Text>}
        </View>
        <Icon name="chevron-right" size={18} />
      </Pressable>
      {onDismiss && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dispensar aviso"
          onPress={onDismiss}
          className="h-touch w-touch items-center justify-center active:opacity-70">
          <Icon name="x" tone="muted" size={18} />
        </Pressable>
      )}
    </View>
  );
}
