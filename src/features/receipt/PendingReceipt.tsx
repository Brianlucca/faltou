import { Text, View } from 'react-native';

import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';

type Props = { finished: boolean; onImport: () => void; onDiscard: () => void };

export function PendingReceipt({ finished, onImport, onDiscard }: Props) {
  return (
    <View className="mx-4 mb-2 gap-2 rounded-control bg-surface px-3.5 py-2.5">
      <View className="flex-row items-center gap-3">
        <Icon name="file-text" tone="primary" />
        <View className="flex-1">
          <Text className="text-body font-bold text-ink">Cupom guardado</Text>
          {finished && <Text className="text-caption text-muted">Reabra para importar.</Text>}
        </View>
      </View>
      <View className="flex-row gap-2.5">
        {!finished && <Button label="Importar" variant="soft" className="flex-1" onPress={onImport} />}
        <Button label="Descartar" variant="ghost" className="flex-1" onPress={onDiscard} />
      </View>
    </View>
  );
}
