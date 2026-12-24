import { useState } from 'react';
import { Text, View } from 'react-native';

import { parseQr } from '@/domain/parseQr';
import { AlertBox } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { CameraScan } from '@/features/scanner/CameraScan';

type Props = {
  onLink: (url: string) => void;
  onPaste: () => void;
  onType: () => void;
  onClose: () => void;
};

export function ScanStep({ onLink, onPaste, onType, onClose }: Props) {
  const [wrong, setWrong] = useState(false);

  const scan = (code: string) => {
    const link = parseQr(code);
    setWrong(!link);
    if (link) onLink(link.url);
  };

  const fallbacks = (variant: 'ghost' | 'camera') => (
    <View className="flex-row gap-2.5">
      <Button label="Colar texto" icon="clipboard" variant={variant} className="flex-1" onPress={onPaste} />
      <Button label="Digitar" icon="plus" variant={variant} className="flex-1" onPress={onType} />
    </View>
  );

  return (
    <CameraScan
      title="QR do cupom"
      types={['qr', 'ean13', 'ean8', 'upc_a', 'upc_e']}
      frame="square"
      onScan={scan}
      onClose={onClose}
      hint={
        <>
          Aponte para o QR no <Text className="font-bold">fim do cupom fiscal</Text>, depois de pagar.{'\n'}
          Código de barras de produto não traz preço.
        </>
      }
      footer={
        <>
          {wrong && (
            <AlertBox title="Isso não é o QR de um cupom" message="Código de barras de produto não traz preço. Procure o QR no fim do cupom fiscal." />
          )}
          {fallbacks('camera')}
        </>
      }
      deniedMessage="Libere a câmera nos ajustes, ou registre a compra de outro jeito."
      fallbacks={fallbacks('ghost')}
    />
  );
}
