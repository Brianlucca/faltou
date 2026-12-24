import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ScrollView, Text } from 'react-native';

import { AccountCard } from '@/features/account/AccountCard';
import { BiometricSetting } from '@/features/security/BiometricSetting';
import { Button } from '@/shared/ui/Button';
import { Header } from '@/shared/ui/Header';
import { openOutside } from '@/services/openOutside';
import { Screen } from '@/shared/ui/Screen';
import { ThemeSetting } from '@/features/settings/ThemeSetting';
import { showTutorial } from '@/features/onboarding/tutorialState';
import { UpdateNotice } from '@/shared/ui/UpdateNotice';

const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL || 'https://faltou-site.vercel.app/';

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
        <Section title="Sobre" />
        <Button label="Abrir o site do Faltou" icon="external-link" variant="ghost" onPress={() => openOutside(SITE_URL)} />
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
