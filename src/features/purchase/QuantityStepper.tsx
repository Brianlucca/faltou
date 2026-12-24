import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import type { Unit } from '@/domain/types';
import { formatQuantity } from '@/shared/lib/format';
import { Icon } from '@/shared/ui/Icon';

const STEPS: Partial<Record<Unit, number>> = { kg: 100, L: 100, g: 100_000, mL: 100_000 };

type Props = {
  quantityMilli: number;
  unit: Unit;
  onChange: (quantityMilli: number) => void;
  onPickUnit: () => void;
};

export function QuantityStepper({ quantityMilli, unit, onChange, onPickUnit }: Props) {
  const [typed, setTyped] = useState<string | null>(null);
  const step = STEPS[unit] ?? 1000;

  const type = (text: string) => {
    setTyped(text);
    onChange(Math.round(Number(text.replace(',', '.')) * 1000) || 0);
  };

  const shift = (delta: number) => {
    setTyped(null);
    onChange(Math.max(quantityMilli + delta, Math.min(quantityMilli, step)));
  };

  return (
    <View className="min-h-[60px] flex-row items-center justify-between rounded-control bg-surface2">
      <Pressable accessibilityRole="button" accessibilityLabel="Diminuir quantidade" onPress={() => shift(-step)} className="min-h-[60px] w-touch items-center justify-center">
        <Icon name="minus" />
      </Pressable>
      <View className="flex-1 flex-row items-center justify-center">
        <TextInput
          accessibilityLabel="Quantidade"
          value={typed ?? formatQuantity(quantityMilli, unit)}
          onChangeText={type}
          onBlur={() => setTyped(null)}
          keyboardType="decimal-pad"
          selectTextOnFocus
          className="min-h-touch min-w-0 flex-1 p-0 pr-1 text-right text-[20px] font-bold tabular-nums text-ink"
        />
        <View className="flex-1 items-start">
          <Pressable accessibilityRole="button" accessibilityLabel={`Unidade: ${unit}. Trocar`} onPress={onPickUnit} className="min-h-touch flex-row items-center px-1">
            <Text className="text-body text-ink">{unit}</Text>
            <Icon name="chevron-down" size={16} />
          </Pressable>
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Aumentar quantidade" onPress={() => shift(step)} className="min-h-[60px] w-touch items-center justify-center">
        <Icon name="plus" />
      </Pressable>
    </View>
  );
}
