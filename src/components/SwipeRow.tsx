import type { ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from './Icon';

/** Atalho: quem não usa o gesto tem um botão de excluir na linha ou na tela de edição. */
export function SwipeRow({ children, onDelete }: { children: ReactNode; onDelete?: () => Promise<boolean> }) {
  const { width } = useWindowDimensions();
  const offset = useSharedValue(0);

  const remove = () => {
    onDelete?.().then((removed) => {
      if (!removed) offset.value = withSpring(0);
    });
  };

  const pan = usePanGesture({
    enabled: !!onDelete,
    activeOffsetX: [-20, 20],
    failOffsetY: [-12, 12],
    onUpdate: (event) => {
      'worklet';
      offset.value = Math.min(0, event.translationX);
    },
    onDeactivate: (event) => {
      'worklet';
      const far = offset.value < -width * 0.4 || (event.velocityX < -900 && offset.value < -48);
      if (far) {
        offset.value = withTiming(-width, { duration: 160 }, () => scheduleOnRN(remove));
      } else {
        offset.value = withSpring(0, { damping: 24, stiffness: 260 });
      }
    },
  });

  const moving = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  const behind = useAnimatedStyle(() => ({ opacity: offset.value < 0 ? 1 : 0 }));

  return (
    <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} layout={LinearTransition.duration(200)}>
      <Animated.View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }, behind]}>
        <View className="flex-1 flex-row items-center justify-end gap-2 bg-missing px-4">
          <Icon name="trash-2" tone="onPrimary" />
          <Text maxFontSizeMultiplier={1.4} className="text-body font-bold text-on-primary">
            Excluir
          </Text>
        </View>
      </Animated.View>
      <GestureDetector gesture={pan} touchAction="pan-y">
        <Animated.View style={moving}>
          <View className="bg-bg">{children}</View>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}
