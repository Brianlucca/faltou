import { use, type ReactNode } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';

import { LockedContext } from './LockedContext';
import { useReduceMotion } from './useReduceMotion';

type Props = {
  title: string;
  message?: string;
  onClose: () => void;
  /** Botões, um embaixo do outro: o texto nunca é cortado. */
  children: ReactNode;
};

export function Dialog({ title, message, onClose, children }: Props) {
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
      <View className="flex-1 items-center justify-center bg-black/55 px-6 py-10">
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
