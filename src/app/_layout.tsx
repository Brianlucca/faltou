import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { LockGate } from '../components/LockGate';
import { Opening } from '../components/Opening';
import { useColors } from '../components/theme';
import '../global.css';
import { DataProvider } from '../storage/useData';

export default function RootLayout() {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const [opening, setOpening] = useState(!reduceMotion);
  return (
    <DataProvider>
      <StatusBar style="auto" />
      <LockGate hold={opening}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
      </LockGate>
      {opening && <Opening onDone={() => setOpening(false)} />}
    </DataProvider>
  );
}
