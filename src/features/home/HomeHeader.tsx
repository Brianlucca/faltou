import { router } from 'expo-router';
import { View } from 'react-native';

import { Header } from '@/shared/ui/Header';
import { IconButton } from '@/shared/ui/IconButton';
import { Segmented } from '@/shared/ui/Segmented';

export type HomeTab = 'purchases' | 'list';

type Props = { tab: HomeTab; onTab: (tab: HomeTab) => void; onShare?: () => void };

export function HomeHeader({ tab, onTab, onShare }: Props) {
  return (
    <View>
      <Header
        title="Faltou"
        logo
        right={
          <View className="flex-row gap-1">
            {onShare && <IconButton name="share-2" label="Compartilhar a lista" onPress={onShare} />}
            <IconButton name="settings" label="Configurações" onPress={() => router.push('/configuracoes')} />
          </View>
        }
      />
      <View className="px-4 pb-3">
        <Segmented<HomeTab>
          value={tab}
          onChange={onTab}
          options={[
            { value: 'purchases', label: 'Compras' },
            { value: 'list', label: 'Lista' },
          ]}
        />
      </View>
    </View>
  );
}
