import type { ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { IconButton } from './IconButton';

type Props = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
};

const TITLE_SIZE = 28;
const MAX_SCALE = 1.4;
/** Largura média de uma letra em negrito, em relação ao tamanho da fonte. */
const LETTER = 0.6;

/** Uma palavra só não tem onde quebrar: a fonte diminui até caber, em vez de cortar. */
function useFittedSize(title: string, taken: number): number | undefined {
  const { width, fontScale } = useWindowDimensions();
  if (title.includes(' ')) return undefined;
  const size = (width - taken) / (title.length * LETTER * Math.min(fontScale, MAX_SCALE));
  return size < TITLE_SIZE ? Math.floor(size) : undefined;
}

export function Header({ title, subtitle, onBack, right }: Props) {
  const fitted = useFittedSize(title, 32 + (onBack ? 60 : 0) + (right ? 60 : 0));
  return (
    <View className="flex-row items-center gap-3 px-4 py-2">
      {onBack && <IconButton name="chevron-left" label="Voltar" onPress={onBack} />}
      <View className="min-h-touch flex-1 justify-center">
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={MAX_SCALE}
          style={fitted ? { fontSize: fitted, lineHeight: fitted + 6 } : undefined}
          className="w-full text-title font-extrabold text-ink">
          {title}
        </Text>
        {subtitle && <Text className="text-caption text-muted">{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}
