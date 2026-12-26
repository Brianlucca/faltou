import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { formatCents } from '@/domain/money';
import { Icon } from './Icon';

type Props = {
  caption: string;
  cents: number;
  detail?: string;
  onPress?: () => void;
  hint?: string;
  compact?: boolean;
};

export function PriceTag({ caption, cents, detail, onPress, hint, compact }: Props) {
  const scale = useSharedValue(1);
  const bump = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  useEffect(() => {
    scale.set(withSequence(withTiming(1.03, { duration: 90 }), withTiming(1, { duration: 140 })));
  }, [cents, scale]);

  return (
    <Animated.View style={bump}>
      <Pressable
        accessible
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityHint={hint}
        disabled={!onPress}
        onPress={onPress}
        className={`min-h-touch flex-row items-center rounded-l-tag rounded-r-card bg-tag pl-10 pr-4 active:opacity-80 ${compact ? 'py-1.5' : 'py-2.5'}`}>
        <View className="absolute left-3.5 h-3 w-3 rounded-full bg-bg" />
        <View className="flex-1">
          <Text className="text-item font-extrabold text-on-tag">{caption}</Text>
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            maxFontSizeMultiplier={1.4}
            className={`font-black tabular-nums text-on-tag ${compact ? 'text-heading' : 'text-total'}`}>
            {formatCents(cents)}
          </Text>
          {detail && <Text className="text-caption font-bold text-on-tag">{detail}</Text>}
        </View>
        {onPress && <Icon name="edit-2" tone="onTag" size={18} />}
      </Pressable>
    </Animated.View>
  );
}
