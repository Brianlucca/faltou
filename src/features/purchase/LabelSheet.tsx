import { useEffect } from 'react';
import { Image, View } from 'react-native';

import type { Label } from '@/domain/parseLabel';
import type { Data, ItemDraft } from '@/domain/types';
import { AlertBox } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { ItemSheet } from './ItemSheet';
import { deletePhoto } from '@/services/ocr';
import { EMPTY_DRAFT } from './useItemDraft';

type Props = {
  data: Data;
  label: Label;
  photo: string;
  total: number;
  purchaseId: string;
  onSave: (draft: ItemDraft) => Promise<void>;
  onRetake: () => void;
  onClose: () => void;
};

function missingPart({ name, prices }: Label): string | null {
  if (name && prices.length) return null;
  if (!name && !prices.length) return 'Não li a etiqueta';
  return name ? 'Não li o preço' : 'Não li o nome';
}

export function LabelSheet({ data, label, photo, total, purchaseId, onSave, onRetake, onClose }: Props) {
  useEffect(() => () => deletePhoto(photo), [photo]);

  const missing = missingPart(label);
  const choosing = label.prices.length > 1;
  const initial: ItemDraft = {
    ...EMPTY_DRAFT,
    name: label.name ?? '',
    unit: label.unit,
    unitCents: choosing ? null : (label.prices[0]?.cents ?? null),
  };
  const title = missing ? 'Digite o que faltou' : choosing ? 'Qual preço vale?' : 'Confira antes de somar';

  return (
    <ItemSheet
      mode="add"
      purchaseId={purchaseId}
      title={title}
      data={data}
      initial={initial}
      total={total}
      choices={choosing ? label.prices : undefined}
      reading={{ focus: !!missing }}
      top={
        <View className="gap-2.5">
          {missing && <AlertBox title={missing} message="Chegue mais perto, sem reflexo, ou digite. O que li já está preenchido." />}
          <Image
            source={{ uri: photo }}
            accessibilityLabel="Foto da etiqueta lida"
            resizeMode="cover"
            className="h-[110px] w-full rounded-control bg-[#2a302d]"
          />
        </View>
      }
      bottom={<Button label="Tirar outra foto" icon="camera" variant="ghost" onPress={onRetake} />}
      onSave={onSave}
      onClose={onClose}
    />
  );
}
