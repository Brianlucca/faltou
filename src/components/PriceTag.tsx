import { Text, View } from 'react-native';

import { formatCents } from '../domain/money';

export function PriceTag({ caption, cents }: { caption: string; cents: number }) {
  return (
    <View
      accessible
      className="flex-row items-center rounded-l-tag rounded-r-card bg-tag py-2.5 pl-10 pr-4">
      <View className="absolute left-3.5 h-3 w-3 rounded-full bg-bg" />
      <View className="flex-1">
        <Text className="text-caption text-on-tag">{caption}</Text>
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          maxFontSizeMultiplier={1.4}
          className="text-total font-black tabular-nums text-on-tag">
          {formatCents(cents)}
        </Text>
      </View>
    </View>
  );
}
