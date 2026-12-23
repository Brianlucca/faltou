import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useAuth } from '../services/auth';
import { Button } from './Button';

export function AccountCard() {
  const { configured, user, signOut } = useAuth();
  const [failed, setFailed] = useState(false);
  const openAccount = () => router.push('/conta');
  const leave = () => {
    setFailed(false);
    signOut().catch(() => setFailed(true));
  };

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
          <Button label="Sair da conta" variant="ghost" onPress={leave} />
          {failed && <Text className="text-caption text-missing">Não consegui sair. Tente de novo.</Text>}
          <Text className="text-caption text-muted">Ao sair, as compras continuam neste aparelho.</Text>
        </>
      ) : (
        <>
          <Text className="text-body text-ink">Você está sem conta. O app funciona normalmente.</Text>
          <Button label="Entrar" onPress={openAccount} />
          <Button label="Criar conta" variant="ghost" onPress={openAccount} />
        </>
      )}
    </View>
  );
}
