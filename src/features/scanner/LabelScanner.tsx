import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { parseLabel, type Label } from '@/domain/parseLabel';
import { AlertBox } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { CameraScan } from './CameraScan';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Header } from '@/shared/ui/Header';
import { canReadText, deletePhoto, readText } from '@/services/ocr';
import { useColors } from '@/shared/theme/theme';

type Props = {
  tabs: ReactNode;
  onRead: (label: Label, photo: string) => void;
  onBarcode: () => void;
  onType: () => void;
  onClose: () => void;
};

export function LabelScanner(props: Props) {
  return canReadText ? <LabelCamera {...props} /> : <Unsupported {...props} />;
}

function Unsupported({ tabs, onBarcode, onType, onClose }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 16 }}>
      <Header title="Ler etiqueta" onBack={onClose} />
      {tabs}
      <EmptyState
        icon="smartphone"
        title="Precisa do app instalado"
        message="A leitura de etiqueta só funciona no app instalado. Por enquanto, use o código de barras ou digite."
      />
      <View className="gap-2.5 px-4">
        <Button label="Usar código de barras" onPress={onBarcode} />
        <Button label="Digitar item" icon="plus" variant="ghost" onPress={onType} />
      </View>
    </View>
  );
}

function LabelCamera({ tabs, onRead, onType, onClose }: Props) {
  const [reading, setReading] = useState(false);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  const active = useRef(true);
  const colors = useColors();

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  const read = async (uri: string) => {
    if (busy.current) return deletePhoto(uri);
    busy.current = true;
    setReading(true);
    setFailed(false);
    try {
      const blocks = await readText(uri);
      if (active.current) return onRead(parseLabel(blocks), uri);
    } catch {
      if (active.current) setFailed(true);
    }
    deletePhoto(uri);
    busy.current = false;
    if (active.current) setReading(false);
  };

  return (
    <View className="flex-1">
      <CameraScan
        title="Ler etiqueta"
        tabs={tabs}
        frame="wide"
        onPhoto={read}
        onClose={onClose}
        hint={
          <>
            Enquadre <Text className="font-bold">uma</Text> etiqueta, com o nome e o preço.
          </>
        }
        footer={
          <>
            {failed && (
              <AlertBox title="Não consegui ler a foto" message="Tente de novo ou digite." />
            )}
            <Button label="Digitar" icon="plus" variant="camera" onPress={onType} />
          </>
        }
        deniedMessage="Libere nos ajustes do aparelho. Enquanto isso, dá para digitar o item."
        fallbacks={<Button label="Digitar item" icon="plus" variant="ghost" onPress={onType} />}
      />
      {reading && (
        <View accessibilityLiveRegion="polite" className="absolute inset-x-8 top-1/3 items-center gap-2 rounded-card bg-surface p-4">
          <ActivityIndicator color={colors.primary} />
          <Text className="text-body text-ink">Lendo a etiqueta…</Text>
        </View>
      )}
    </View>
  );
}
