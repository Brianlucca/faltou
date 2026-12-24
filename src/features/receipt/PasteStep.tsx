import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import type { Receipt } from '@/domain/parseReceipt';
import { AlertBox } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { openOutside } from '@/services/openOutside';
import { Header } from '@/shared/ui/Header';
import { Screen } from '@/shared/ui/Screen';
import { useColors } from '@/shared/theme/theme';
import { useKeyboardVisible } from '@/shared/hooks/useKeyboardVisible';
import { MAX_TEXT, readReceipt } from './readReceipt';

const STEPS = ['Abra a página no navegador.', 'Selecione tudo e copie.', 'Volte aqui, toque e segure no campo e cole.'];

type Props = {
  url?: string;
  text: string;
  onText: (text: string) => void;
  onReceipt: (receipt: Receipt) => void;
  onType: () => void;
  onBack: () => void;
};

export function PasteStep({ url, text, onText, onReceipt, onType, onBack }: Props) {
  const [unknown, setUnknown] = useState(false);
  const colors = useColors();
  const keyboard = useKeyboardVisible();

  const read = () => {
    const receipt = readReceipt(text);
    setUnknown(!receipt.items.length);
    if (receipt.items.length) onReceipt(receipt);
  };

  return (
    <Screen
      header={<Header title="Colar texto" subtitle="plano B" onBack={onBack} />}
      footer={
        <>
          {unknown && <AlertBox title="Não reconheci itens nesse texto" message="Cole outro texto ou digite os itens." />}
          {unknown && <Button label="Digitar" icon="plus" variant="ghost" onPress={onType} />}
          <Button label="Ler itens do texto" disabled={!text.trim()} onPress={read} />
        </>
      }>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-3 px-4 pb-4">
        {STEPS.map((step, index) => (
          <View key={step} className="flex-row items-center gap-2.5">
            <View className="h-7 w-7 items-center justify-center rounded-full bg-tag">
              <Text className="text-caption font-extrabold text-on-tag">{index + 1}</Text>
            </View>
            <Text className="flex-1 text-body text-ink">{step}</Text>
          </View>
        ))}
        {url && <Button label="Abrir no navegador" variant="ghost" onPress={() => openOutside(url)} />}
        <TextInput
          accessibilityLabel="Texto do cupom"
          value={text}
          onChangeText={onText}
          maxLength={MAX_TEXT}
          multiline
          autoCorrect={false}
          placeholder="Cole aqui o texto do cupom"
          placeholderTextColor={colors.muted}
          textAlignVertical="top"
          className={`${keyboard ? 'h-32' : 'h-56'} rounded-control border-[1.5px] border-field bg-surface p-3 text-caption text-ink`}
        />
      </ScrollView>
    </Screen>
  );
}
