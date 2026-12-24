import { Pressable, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { UndoNotice } from '@/shared/hooks/useUndo';

export function Toast({ notice }: { notice: UndoNotice | null }) {
  if (!notice) return null;
  return (
    <Animated.View key={notice.message} entering={FadeInDown.duration(180)}>
      <View accessibilityLiveRegion="polite" className="min-h-touch flex-row items-center rounded-control bg-ink pl-3">
        <Text className="flex-1 py-1 text-caption text-bg">{notice.message}</Text>
        <Pressable accessibilityRole="button" onPress={notice.undo} className="min-h-touch justify-center px-3">
          <Text className="text-caption font-extrabold text-bg underline">Desfazer</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}
