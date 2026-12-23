import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ScrollView, Text } from 'react-native';

import { AccountCard } from '../components/AccountCard';
import { BiometricSetting } from '../components/BiometricSetting';
import { Header } from '../components/Header';
import { Screen } from '../components/Screen';

export default function Settings() {
  return (
    <Screen header={<Header title="Configurações" onBack={() => router.back()} />}>
      <ScrollView contentContainerClassName="gap-2 px-4 pb-4">
        <Text accessibilityRole="header" className="text-body font-bold text-muted">
          Conta
        </Text>
        <AccountCard />
        <Text accessibilityRole="header" className="mt-4 text-body font-bold text-muted">
          Segurança
        </Text>
        <BiometricSetting />
        <Text className="mt-6 text-center text-caption text-muted">Faltou · versão {Constants.expoConfig?.version}</Text>
      </ScrollView>
    </Screen>
  );
}
