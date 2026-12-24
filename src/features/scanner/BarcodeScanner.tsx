import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { Button } from '@/shared/ui/Button';
import { CameraScan } from './CameraScan';

type Props = { onCode: (code: string) => void; onType: () => void; onClose: () => void; tabs?: ReactNode };

export function BarcodeScanner({ onCode, onType, onClose, tabs }: Props) {
  return (
    <CameraScan
      title="Ler código"
      tabs={tabs}
      types={['ean13', 'ean8', 'upc_a', 'upc_e']}
      frame="wide"
      onScan={onCode}
      onClose={onClose}
      hint={
        <>
          Aponte para as barras da embalagem.{'\n'}
          <Text className="font-bold">Dá o nome. O preço você digita.</Text>
        </>
      }
      footer={<Button label="Digitar" icon="plus" variant="camera" onPress={onType} />}
      deniedMessage="Libere nos ajustes do aparelho. Enquanto isso, dá para digitar o item."
      fallbacks={<Button label="Digitar item" icon="plus" variant="ghost" onPress={onType} />}
    />
  );
}
