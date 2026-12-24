import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import type { Data } from '@/domain/types';
import { useData } from '@/storage/useData';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { useColors } from '@/shared/theme/theme';

export function DataGate({ children }: { children: (data: Data) => ReactNode }) {
  const { data, failed, reload } = useData();
  const colors = useColors();

  if (data) return children(data);
  return (
    <View className="flex-1 justify-center bg-bg">
      {failed ? (
        <EmptyState icon="alert-triangle" title="Não consegui abrir suas compras" message="Nada foi apagado.">
          <Button label="Tentar de novo" onPress={reload} />
        </EmptyState>
      ) : (
        <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Carregando" />
      )}
    </View>
  );
}
