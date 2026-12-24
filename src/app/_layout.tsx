import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { vars } from 'nativewind';
import { useEffect, useState } from 'react';
import { useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

import { LockGate } from '@/features/security/LockGate';
import { clearOldPhotos } from '@/services/ocr';
import { useUsagePing } from '@/services/usage';
import { Opening } from '@/features/onboarding/Opening';
import { cssVariables } from '@/shared/theme/palettes';
import { paintSystemBackground } from '@/shared/theme/systemBackground';
import { useColors } from '@/shared/theme/theme';
import { Tutorial } from '@/features/onboarding/Tutorial';
import { loadTutorial } from '@/features/onboarding/tutorialState';
import { loadThemeMode } from '@/shared/theme/themeMode';
import '@/global.css';
import { DataProvider } from '@/storage/useData';

export default function RootLayout() {
  const colors = useColors();
  const dark = useColorScheme() === 'dark';
  const reduceMotion = useReducedMotion();
  const [opening, setOpening] = useState(!reduceMotion);

  useUsagePing();
  useEffect(() => {
    loadThemeMode();
    loadTutorial();
    clearOldPhotos();
  }, []);
  useEffect(() => {
    paintSystemBackground(colors.bg);
  }, [colors.bg]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={[{ flex: 1 }, vars(cssVariables(colors))]}>
        <DataProvider>
          {!opening && <StatusBar style={dark ? 'light' : 'dark'} />}
          <LockGate hold={opening}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
          </LockGate>
          {!opening && <Tutorial />}
          {opening && <Opening onDone={() => setOpening(false)} />}
        </DataProvider>
      </View>
    </GestureHandlerRootView>
  );
}
