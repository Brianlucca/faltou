import type { ReactNode } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardVisible } from '@/shared/hooks/useKeyboardVisible';

type Props = {
  header: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  solidFooter?: boolean;
};

export function Screen({ header, children, footer, solidFooter }: Props) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardVisible();
  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1">
      <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
        {header}
        <View className="flex-1">{children}</View>
        <View
          className={`gap-2.5 px-4 pt-2.5 ${solidFooter ? 'border-t border-line bg-surface' : ''}`}
          style={{ paddingBottom: keyboard ? 10 : insets.bottom + 16 }}>
          {footer}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
