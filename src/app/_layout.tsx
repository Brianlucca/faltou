import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { LockGate } from '../components/LockGate';
import { useColors } from '../components/theme';
import '../global.css';
import { DataProvider } from '../storage/useData';

export default function RootLayout() {
  const colors = useColors();
  return (
    <DataProvider>
      <StatusBar style="auto" />
      <LockGate>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
      </LockGate>
    </DataProvider>
  );
}
