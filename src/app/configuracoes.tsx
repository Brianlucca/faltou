import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ScrollView, Text } from 'react-native';

import { AccountCard } from '../components/AccountCard';
import { BiometricSetting } from '../components/BiometricSetting';
import { Header } from '../components/Header';
import { Screen } from '../components/Screen';
import { ThemeSetting } from '../components/ThemeSetting';
import { UpdateNotice } from '../components/UpdateNotice';

export default function Settings() {
  return (
    <Screen header={<Header title="Configurações" onBack={() => router.back()} />}>
      <ScrollView contentContainerClassName="gap-2 px-4 pb-4">
        <UpdateNotice className="mb-2" />
        <Section title="Aparência" />
        <ThemeSetting />
        <Section title="Conta" />
        <AccountCard />
        <Section title="Segurança" />
        <BiometricSetting />
        <Text className="mt-6 text-center text-caption text-muted">Faltou · versão {Constants.expoConfig?.version}</Text>
      </ScrollView>
    </Screen>
  );
}

function Section({ title }: { title: string }) {
  return (
    <Text accessibilityRole="header" className="mt-3 text-body font-bold text-muted">
      {title}
    </Text>
  );
}
