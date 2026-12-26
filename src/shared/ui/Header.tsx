import { useState, type ReactNode } from 'react';
import { Image, Text, useWindowDimensions, View } from 'react-native';

import { IconButton } from './IconButton';
import { useColors } from '@/shared/theme/theme';

type Props = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
  below?: ReactNode;
  logo?: boolean;
};

const TITLE_SIZE = 28;
const MIN_SIZE = 18;
const MAX_SCALE = 1.4;
const TOUCH = 48;

function useFittedTitle(title: string) {
  const { width, fontScale } = useWindowDimensions();
  const key = `${title}:${width}:${fontScale}`;
  const [fit, setFit] = useState({ key, size: TITLE_SIZE });
  const size = fit.key === key ? fit.size : TITLE_SIZE;
  const allowed = title.includes(' ') ? 2 : 1;
  const onLines = (lines: number) => {
    if (lines > allowed && size > MIN_SIZE) setFit({ key, size: size - 2 });
  };
  return { size, onLines };
}

export function Header({ title, subtitle, onBack, right, logo, below }: Props) {
  const { size, onLines } = useFittedTitle(title);
  const colors = useColors();
  const inset = Math.max(0, (TOUCH - size - 6) / 2);
  return (
    <View className="flex-row items-start gap-3 px-4 py-2">
      {onBack && <IconButton name="chevron-left" label="Voltar" onPress={onBack} />}
      {logo && (
        <Image
          source={require('../../../assets/images/android-icon-monochrome.png')}
          accessibilityRole="image"
          accessibilityLabel="Logo do Faltou"
          style={{ width: 76, height: 76, margin: -14, tintColor: colors.primary }}
        />
      )}
      <View className="min-h-touch flex-1 justify-center" style={{ paddingTop: subtitle || below ? inset : 0 }}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={MAX_SCALE}
          textBreakStrategy="simple"
          android_hyphenationFrequency="none"
          onTextLayout={(event) => onLines(event.nativeEvent.lines.length)}
          style={{ fontSize: size, lineHeight: size + 6 }}
          className="w-full font-extrabold text-ink">
          {title}
        </Text>
        {subtitle && <Text className="text-caption text-muted">{subtitle}</Text>}
        {below}
      </View>
      {right}
    </View>
  );
}
