import { useEffect, useState } from 'react';
import { BackHandler, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/shared/ui/Button';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { closeTutorial, useTutorialOpen } from './tutorialState';

const STEPS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'shopping-cart',
    title: 'Anote enquanto compra',
    text: 'Abra uma compra e toque em "Adicionar item". O botão "Câmera" lê a etiqueta ou o código de barras.',
  },
  {
    icon: 'move',
    title: 'Arraste para os lados',
    text: 'Na compra e na lista, arraste o item para a direita para editar ou para a esquerda para apagar. No Faltou, para a esquerda é "Este mês não".',
  },
  {
    icon: 'maximize',
    title: 'Importe o cupom fiscal',
    text: 'Depois de pagar, abra a compra e toque em "Cupom" no alto. Na conferência, toque no item com o lápis para corrigir o que veio errado.',
  },
  {
    icon: 'target',
    title: 'Controle o gasto',
    text: 'Toque no preço grande para dizer até quanto quer gastar. Ao tocar em "Finalizar compra", você vê o resumo dela.',
  },
  {
    icon: 'list',
    title: 'Faça sua lista',
    text: 'Anote na aba "Lista". Com a compra pronta, "Usar como lista do mês que vem" põe os itens dela lá.',
  },
  {
    icon: 'tag',
    title: 'Compare os preços',
    text: 'Em "Preços", veja o que subiu ou baixou. Produto com dois nomes? Abra e use "Juntar com outro nome". Para desfazer, "Separar".',
  },
  {
    icon: 'help-circle',
    title: 'Ficou em dúvida?',
    text: 'O "?" explica a parte onde ele aparece. Na engrenagem você muda as cores, entra na conta e vê este tutorial de novo.',
  },
];

export function Tutorial() {
  return useTutorialOpen() ? <Steps /> : null;
}

function Steps() {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (index) setIndex(index - 1);
      else closeTutorial();
      return true;
    });
    return () => back.remove();
  }, [index]);

  return (
    <View
      accessibilityViewIsModal
      className="absolute inset-0 bg-bg px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }}>
      <ScrollView contentContainerClassName="grow items-center justify-center gap-5">
        <View className="h-28 w-28 items-center justify-center rounded-card bg-surface">
          <Icon name={step.icon} tone="primary" size={56} />
        </View>
        <Text accessibilityRole="header" className="text-center text-[26px] font-extrabold text-ink">
          {step.title}
        </Text>
        <Text className="text-center text-item text-ink">{step.text}</Text>
      </ScrollView>
      <Text className="mb-3 text-center text-caption text-muted">
        {index + 1} de {STEPS.length}
      </Text>
      <View className="gap-2.5">
        <Button label={last ? 'Começar' : 'Próximo'} onPress={last ? closeTutorial : () => setIndex(index + 1)} />
        {!last && <Button label="Pular" variant="ghost" onPress={closeTutorial} />}
      </View>
    </View>
  );
}
