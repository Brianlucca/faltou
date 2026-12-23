import { useState } from 'react';
import { Text, View } from 'react-native';

import { Segmented } from './Segmented';
import { saveThemeMode, useThemeMode, type ThemeMode } from './themeMode';

const OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'auto', label: 'Automático' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
];

export function ThemeSetting() {
  const mode = useThemeMode();
  const [failed, setFailed] = useState(false);
  const change = (next: ThemeMode) => {
    setFailed(false);
    saveThemeMode(next).catch(() => setFailed(true));
  };

  return (
    <View className="gap-2 rounded-card bg-surface p-4">
      <Segmented value={mode} options={OPTIONS} onChange={change} />
      <Text className="text-caption text-muted">
        {mode === 'auto' ? 'Segue o tema do aparelho.' : `Sempre ${mode === 'dark' ? 'escuro' : 'claro'} neste app.`}
      </Text>
      {failed && <Text className="text-caption text-missing">Não consegui guardar a escolha.</Text>}
    </View>
  );
}
