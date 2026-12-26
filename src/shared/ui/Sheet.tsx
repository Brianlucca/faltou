import { use, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LockedContext } from '@/shared/hooks/LockedContext';
import { useKeyboardVisible } from '@/shared/hooks/useKeyboardVisible';
import { useReduceMotion } from '@/shared/hooks/useReduceMotion';

type Props = {
  onClose: () => void;
  children: ReactNode;
  full?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  page?: string;
};

export function Sheet({ onClose, children, full, header, footer, page }: Props) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const keyboard = useKeyboardVisible();
  const locked = use(LockedContext);
  const bottomSpace = keyboard ? 8 : insets.bottom + 16;

  return (
    <Modal
      visible={!locked}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={reduceMotion ? 'none' : 'slide'}
      onRequestClose={onClose}>
      {full ? (
        children
      ) : (
        <KeyboardAvoidingView behavior="padding" className="flex-1 bg-black/45">
          <Pressable accessibilityLabel="Fechar" onPress={onClose} className="flex-1" style={{ minHeight: insets.top }} />
          <View className="shrink rounded-t-sheet bg-surface">
            {header && <View className="px-4 pb-2.5 pt-2">{header}</View>}
            <ScrollView
              key={page}
              keyboardShouldPersistTaps="handled"
              contentContainerClassName={`gap-2.5 px-4 ${header ? '' : 'pt-2'}`}>
              {children}
              {!footer && <View style={{ height: bottomSpace }} />}
            </ScrollView>
            {footer && (
              <View className="gap-2 px-4 pt-2.5" style={{ paddingBottom: bottomSpace }}>
                {footer}
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      )}
    </Modal>
  );
}
