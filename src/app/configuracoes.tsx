import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ScrollView, Text } from 'react-native';

import { AccountCard } from '../components/AccountCard';
import { BiometricSetting } from '../components/BiometricSetting';
import { Button } from '../components/Button';
import { Header } from '../components/Header';
import { openOutside } from '../components/openOutside';
import { Screen } from '../components/Screen';
import { ThemeSetting } from '../components/ThemeSetting';
import { showTutorial } from '../components/tutorialState';
import { UpdateNotice } from '../components/UpdateNotice';

const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL;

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
        <Section title="Ajuda" />
        <Button label="Ver o tutorial" icon="help-circle" variant="ghost" onPress={showTutorial} />
        {SITE_URL?.startsWith('https://') && (
          <>
            <Section title="Sobre" />
            <Button label="Abrir o site do Faltou" icon="external-link" variant="ghost" onPress={() => openOutside(SITE_URL)} />
          </>
        )}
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
