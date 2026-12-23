import { Pressable, Text, View } from 'react-native';

type Option<T> = { value: T; label: string };

type Props<T> = { options: Option<T>[]; value: T; onChange: (value: T) => void };

export function Segmented<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    // Com fonte grande as opções descem de linha; nenhuma é cortada.
    <View className="flex-row flex-wrap rounded-control bg-surface2 p-1">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={`min-h-touch grow items-center justify-center rounded-[10px] border-[1.5px] px-2.5 ${selected ? 'border-field bg-surface' : 'border-transparent'}`}>
            <Text maxFontSizeMultiplier={1.8} className={`text-center text-body text-ink ${selected ? 'font-bold' : ''}`}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
