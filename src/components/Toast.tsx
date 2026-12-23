import { Pressable, Text, View } from 'react-native';

import type { UndoNotice } from './useUndo';

export function Toast({ notice }: { notice: UndoNotice | null }) {
  if (!notice) return null;
  return (
    <View accessibilityLiveRegion="polite" className="min-h-touch flex-row items-center rounded-control bg-ink pl-3">
      <Text className="flex-1 text-caption text-bg">{notice.message}</Text>
      <Pressable accessibilityRole="button" onPress={notice.undo} className="min-h-touch justify-center px-3">
        <Text className="text-caption font-extrabold text-bg underline">Desfazer</Text>
      </Pressable>
    </View>
  );
}
