import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { vars } from 'nativewind';
import { useEffect, useState } from 'react';
import { useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

import { LockGate } from '../components/LockGate';
import { clearOldPhotos } from '../components/ocr';
import { Opening } from '../components/Opening';
import { cssVariables } from '../components/palettes';
import { paintSystemBackground } from '../components/systemBackground';
import { useColors } from '../components/theme';
import { Tutorial } from '../components/Tutorial';
import { loadTutorial } from '../components/tutorialState';
import { loadThemeMode } from '../components/themeMode';
import '../global.css';
import { DataProvider } from '../storage/useData';

export default function RootLayout() {
  const colors = useColors();
  const dark = useColorScheme() === 'dark';
  const reduceMotion = useReducedMotion();
  const [opening, setOpening] = useState(!reduceMotion);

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
