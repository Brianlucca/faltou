import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { openUpdate, useUpdate } from '../services/version';
import { Icon } from './Icon';

export function UpdateNotice({ className = '' }: { className?: string }) {
  const update = useUpdate();
  const [failed, setFailed] = useState(false);
  if (!update) return null;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Tem versão nova do Faltou, ${update.version}. Baixar`}
      onPress={() => openUpdate(update).catch(() => setFailed(true))}
      className={`min-h-touch flex-row items-center gap-3 rounded-control border-[1.5px] border-line bg-surface px-3.5 py-2 active:opacity-70 ${className}`}>
      <Icon name="download" tone="primary" size={20} />
      <View className="flex-1">
        <Text className="text-caption text-ink">
          {failed ? 'Não consegui abrir o download' : `Tem versão nova (${update.version})`}
        </Text>
      </View>
      <Text className="text-caption font-extrabold text-primary">Baixar</Text>
    </Pressable>
  );
}
