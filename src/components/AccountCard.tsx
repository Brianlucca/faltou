import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { useAuth } from '../services/auth';
import { Button } from './Button';
import { SyncLine } from './SyncLine';

export function AccountCard() {
  const { configured, user } = useAuth();
  const openAccount = () => router.push('/conta');

  if (!configured) {
    return (
      <View className="gap-1 rounded-card border-2 border-dashed border-line p-4">
        <Text className="text-item font-semibold text-ink">Conta ainda não disponível.</Text>
        <Text className="text-caption text-muted">Suas compras ficam salvas no aparelho.</Text>
      </View>
    );
  }

  return (
    <View className="gap-2.5 rounded-card bg-surface p-4">
      {user ? (
        <>
          <View>
            <Text className="text-caption text-muted">Conectado como</Text>
            <Text className="text-item font-semibold text-ink">{user.email}</Text>
          </View>
          <SyncLine />
          <Button label="Gerenciar conta" icon="user" variant="ghost" onPress={openAccount} />
        </>
      ) : (
        <>
          <Text className="text-body text-ink">Você está sem conta. O app funciona normalmente.</Text>
          <Button label="Entrar ou criar conta" onPress={openAccount} />
        </>
      )}
    </View>
  );
}
