import { useState } from 'react';
import { Pressable, Text, useColorScheme, View } from 'react-native';

import { Icon } from '@/shared/ui/Icon';
import { paletteColors, PALETTES, type PaletteId } from '@/shared/theme/palettes';
import { Segmented } from '@/shared/ui/Segmented';
import { savePalette, saveThemeMode, usePalette, useThemeMode, type ThemeMode } from '@/shared/theme/themeMode';

const OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'auto', label: 'Automático' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
];

export function ThemeSetting() {
  const mode = useThemeMode();
  const palette = usePalette();
  const dark = useColorScheme() === 'dark';
  const [failed, setFailed] = useState(false);
  const change = (next: ThemeMode) => {
    setFailed(false);
    saveThemeMode(next).catch(() => setFailed(true));
  };

  const pick = (next: PaletteId) => {
    setFailed(false);
    savePalette(next).catch(() => setFailed(true));
  };

  return (
    <View className="gap-2 rounded-card bg-surface p-4">
      <Segmented value={mode} options={OPTIONS} onChange={change} />
      <Text className="text-caption text-muted">
        {mode === 'auto' ? 'Segue o tema do aparelho.' : `Sempre ${mode === 'dark' ? 'escuro' : 'claro'} neste app.`}
      </Text>
      <Text accessibilityRole="header" className="mt-2 text-body font-bold text-ink">
        Cores
      </Text>
      <View accessibilityRole="radiogroup" className="gap-2">
        {PALETTES.map(({ id, name }) => {
          const selected = id === palette;
          const sample = paletteColors(id, dark);
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityLabel={name}
              accessibilityState={{ checked: selected }}
              onPress={() => pick(id)}
              className={`min-h-touch flex-row items-center gap-3 rounded-control border-2 px-3 py-2 active:opacity-70 ${selected ? 'border-primary' : 'border-line'}`}>
              <View className="flex-row gap-1">
                {[sample.primary, sample.tag, sample.bg].map((color, index) => (
                  <View key={index} className="h-6 w-6 rounded-full border border-field" style={{ backgroundColor: color }} />
                ))}
              </View>
              <Text className={`flex-1 text-body text-ink ${selected ? 'font-bold' : ''}`}>{name}</Text>
              <View className="w-6">{selected && <Icon name="check" tone="primary" />}</View>
            </Pressable>
          );
        })}
      </View>
      {failed && <Text className="text-caption text-missing">Não consegui guardar a escolha.</Text>}
    </View>
  );
}
