import { useEffect, type ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon, type IconName } from './Icon';

const PEEK = 112;

type Props = {
  children: ReactNode;
  onDelete?: () => Promise<boolean>;
  onEdit?: () => void;
  peek?: boolean;
  onPeeked?: () => void;
  deleteLabel?: string;
  deleteIcon?: IconName;
};

export function SwipeRow(props: Props) {
  const { children, onDelete, onEdit, peek, onPeeked, deleteLabel = 'Apagar', deleteIcon = 'trash-2' } = props;
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const canDelete = !!onDelete;
  const canEdit = !!onEdit;

  useEffect(() => {
    if (!peek || reduceMotion) return;
    const timer = setTimeout(() => {
      const show = (to: number) =>
        withSequence(withTiming(to, { duration: 260 }), withDelay(700, withTiming(0, { duration: 220 })));
      const sides = [canEdit && PEEK, canDelete && -PEEK].filter((to) => to !== false);
      offset.set(withSequence(...sides.map((to, index) => withDelay(index * 150, show(to)))));
      onPeeked?.();
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peek, reduceMotion]);

  const remove = () => {
    onDelete?.().then((removed) => {
      if (!removed) offset.set(withSpring(0));
    });
  };
  const edit = () => onEdit?.();

  const pan = usePanGesture({
    enabled: canDelete || canEdit,
    activeOffsetX: [-20, 20],
    failOffsetY: [-12, 12],
    onUpdate: (event) => {
      'worklet';
      offset.set(Math.max(canDelete ? -width : 0, Math.min(canEdit ? width : 0, event.translationX)));
    },
    onDeactivate: (event) => {
      'worklet';
      const toDelete = offset.value < -width * 0.4 || (event.velocityX < -900 && offset.value < -48);
      const toEdit = offset.value > width * 0.3 || (event.velocityX > 900 && offset.value > 48);
      if (toDelete) {
        offset.set(withTiming(-width, { duration: 160 }, () => scheduleOnRN(remove)));
        return;
      }
      offset.set(withSpring(0, { damping: 24, stiffness: 260 }));
      if (toEdit) scheduleOnRN(edit);
    },
  });

  const moving = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));

  return (
    <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} layout={LinearTransition.duration(200)}>
      {canEdit && <Behind offset={offset} side={1} icon="edit-2" label="Editar" />}
      {canDelete && <Behind offset={offset} side={-1} icon={deleteIcon} label={deleteLabel} />}
      <GestureDetector gesture={pan} touchAction="pan-y">
        <Animated.View style={moving}>
          <View className="bg-bg">{children}</View>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

type BehindProps = { offset: SharedValue<number>; side: 1 | -1; icon: IconName; label: string };

function Behind({ offset, side, icon, label }: BehindProps) {
  const shown = useAnimatedStyle(() => ({ opacity: offset.value * side > 0 ? 1 : 0 }));
  return (
    <Animated.View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }, shown]}>
      <View className={`flex-1 flex-row items-center gap-2 px-4 ${side > 0 ? 'justify-start bg-primary' : 'justify-end bg-missing'}`}>
        <Icon name={icon} tone="onPrimary" />
        <Text maxFontSizeMultiplier={1.4} className="text-body font-bold text-on-primary">
          {label}
        </Text>
      </View>
    </Animated.View>
  );
}
