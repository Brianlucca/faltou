import { use, type ReactNode } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LockedContext } from '@/shared/hooks/LockedContext';
import { useReduceMotion } from '@/shared/hooks/useReduceMotion';

type Props = {
  title: string;
  message?: string;
  onClose: () => void;
  children: ReactNode;
};

export function Dialog({ title, message, onClose, children }: Props) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const locked = use(LockedContext);

  return (
    <Modal
      visible={!locked}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={onClose}>
      <View
        className="flex-1 items-center justify-center bg-black/55 px-6"
        style={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }}>
        <View accessibilityViewIsModal className="max-h-full w-full max-w-[420px] gap-4 rounded-sheet bg-surface p-5">
            <ScrollView className="shrink grow-0" contentContainerClassName="gap-2">
              <Text accessibilityRole="header" className="text-heading font-extrabold text-ink">
                {title}
              </Text>
              {message && <Text className="text-body text-muted">{message}</Text>}
            </ScrollView>
          <View className="gap-2">{children}</View>
        </View>
      </View>
    </Modal>
  );
}
