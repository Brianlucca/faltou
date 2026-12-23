import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

import { LockGate } from '../components/LockGate';
import { Opening } from '../components/Opening';
import { paintSystemBackground } from '../components/systemBackground';
import { useColors } from '../components/theme';
import { loadThemeMode } from '../components/themeMode';
import '../global.css';
import { DataProvider } from '../storage/useData';

export default function RootLayout() {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const [opening, setOpening] = useState(!reduceMotion);

  useEffect(() => {
    loadThemeMode();
  }, []);
  useEffect(() => {
    paintSystemBackground(colors.bg);
  }, [colors.bg]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <DataProvider>
        <StatusBar style="auto" />
        <LockGate hold={opening}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
        </LockGate>
        {opening && <Opening onDone={() => setOpening(false)} />}
      </DataProvider>
    </GestureHandlerRootView>
  );
}
